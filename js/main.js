// 컴포지션 루트: 모든 객체를 만들고 연결하는 유일한 곳 (DIP — 다른 모듈은 구체 생성 대신 주입받는다).
import { RULES, START_TERRITORY, MAP, BUILD_MENU, BUILDINGS, CARGO, THEMES, THEME_LAYOUT } from './core/config.js';
import { EventBus } from './core/events.js';
import { formatGold, formatDuration } from './core/util.js';
import { iso } from './render/camera.js';
import { BuildingFactory } from './model/buildings.js';
import { MapGenerator } from './world/mapGenerator.js';
import { TrackNetwork } from './network/trackNetwork.js';
import { RouteBuilder } from './network/routeBuilder.js';
import { BuildingRegistry } from './systems/registry.js';
import { RouteSystem } from './systems/routeSystem.js';
import { IncomeTracker } from './systems/income.js';
import { Clock, Simulation } from './systems/simulation.js';
import { Wallet } from './services/wallet.js';
import { BuildService } from './services/buildService.js';
import { TrackService } from './services/trackService.js';
import { RouteService } from './services/routeService.js';
import { TrainService } from './services/trainService.js';
import { TerritoryService } from './services/territoryService.js';
import { ExpansionService } from './services/expansionService.js';
import { TerrainService } from './services/terrainService.js';
import { GoalService } from './services/goalService.js';
import { UndoService } from './services/undoService.js';
import { TutorialService } from './services/tutorialService.js';
import { SkillService } from './services/skillService.js';
import { DayCycle } from './services/dayCycle.js';
import { SkillTreeModal } from './ui/skillTree.js';
import { MODS } from './core/skills.js';
import { TrackPlanner } from './planning/trackPlanner.js';
import { LocalStorageRepository, MemoryRepository } from './persistence/storage.js';
import { GameSerializer } from './persistence/gameSerializer.js';
import { Commands } from './app/commands.js';
import { ViewState } from './app/viewState.js';
import { Camera } from './render/camera.js';
import { Renderer } from './render/renderer.js';
import { Effects } from './render/effects.js';
import { buildingThumbnails } from './render/thumbnails.js';
import { themeIconUrls } from './render/themeIcons.js';
import { SelectTool, TrackTool, BuildTool, DemolishTool } from './input/tools.js';
import { InputController } from './input/inputController.js';
import { Toasts } from './ui/toasts.js';
import { InfoBar, SpeedBar, ToolDock, SidePanel, InfoDock, ExplorePicker } from './ui/hud.js';
import { ContextMenu } from './ui/contextMenu.js';
import { DayBar, DayReport } from './ui/dayUi.js';
import { Sound } from './ui/sound.js';
import { TutorialOverlay } from './ui/tutorialOverlay.js';
import { Inspector } from './ui/inspector.js';
import { RouteList, GoalBanner, CursorTip, HelpModal } from './ui/panels.js';
import { $ } from './ui/dom.js';


function createGame(events) {
  const clock = new Clock();
  const registry = new BuildingRegistry();
  const factory = new BuildingFactory();
  const generator = new MapGenerator(factory, registry, MAP.SEED);
  const world = generator.generate();
  const network = new TrackNetwork(world);
  const wallet = new Wallet(events, RULES.startGold);
  const routes = new RouteSystem({ world, builder: new RouteBuilder(world, network), registry, events, clock });
  const income = new IncomeTracker(clock);
  const undo = new UndoService(events);
  const services = {
    build: new BuildService({ factory, registry, wallet, events, world }),
    track: new TrackService({ network, routes, registry, wallet, events }),
    route: new RouteService({ routes, events }),
    train: new TrainService({ routes, wallet, events, world }),
    territory: new TerritoryService({ world, wallet, events }),
  };
  const goals = new GoalService({ events, registry, routes });
  const skills = new SkillService({ events, world, registry, goals });
  const expansion = new ExpansionService({ world, generator, events });
  const terrainService = new TerrainService({ world, wallet, events, skills });
  services.expansion = expansion; services.terrain = terrainService; services.skills = skills;
  const cycle = new DayCycle({ events, wallet, registry, routes, world, income });
  const simulation = new Simulation({ clock, registry, routes, income, wallet, events, cycle });
  const planner = new TrackPlanner(world, network);
  const tutorial = new TutorialService({ events, world, network, planner, wallet });
  return { events, clock, registry, factory, world, network, wallet, routes, income, undo, services, goals, skills, simulation,
    territories: services.territory, planner, tutorial, expansion, terrainService, cycle };
}

function boot() {
  const events = new EventBus();
  const game = createGame(events);
  const tutorial = game.tutorial;
  // 미리보기 모드: 전 영토 개방·저장 안 함 (preview.html 또는 ?preview)
  const PREVIEW = !!window.__TRAIN_PREVIEW || new URLSearchParams(location.search).has('preview');
  const repo = PREVIEW ? new MemoryRepository() : new LocalStorageRepository('train-loop-save');
  const serializer = new GameSerializer();
  const view = new ViewState(events);
  const camera = new Camera();
  const sound = new Sound();
  const effects = new Effects();
  const toasts = new Toasts($('#toasts'));
  let quiet = false; // 오프라인 정산 중에는 연출·알림 생략
  const notify = (text, tone) => { if (quiet) return; toasts.show(text, tone); if (tone === 'bad') sound.play('error'); };
  const commands = new Commands({ services: game.services, registry: game.registry, routes: game.routes, undo: game.undo, notify, view });
  // 짓기·사기·철거는 밤에만
  commands.dayGate = () => game.cycle.isDay ? '낮에는 열차가 달리는 중이에요 — 짓기·사기는 밤에 해요' : null;

  const themeIcons = themeIconUrls();
  const thumbnails = buildingThumbnails(BUILD_MENU);
  const menu = { close() {}, openAt() {}, open: false }; // 아래에서 ContextMenu로 바꿔 낀다 (도구가 먼저 만들어지므로)
  const toolCtx = { game, commands, view, notify, camera, tutorial, menu: null, isDay: () => game.cycle.isDay };
  const tools = { select: new SelectTool(toolCtx), track: new TrackTool(toolCtx), build: new BuildTool(toolCtx), demolish: new DemolishTool(toolCtx) };
  view.setTool(tools.select);

  // ── 튜토리얼이 막는 행동 (가벼운 강제) ──
  const blocked = () => { notify('지금은 안내 카드를 따라 해 주세요', 'warn'); sound.play('error'); };
  const locked = () => tutorial.active ? { tool: id => tutorial.allowsTool(id), build: t => tutorial.allowsBuild(t), train: t => tutorial.allowsTrain(t), routes: false, undo: false } : null;

  const canvas = $('#map');
  const unlock = T => { if (tutorial.active) return blocked(); commands.unlock(T); };
  const explorePicker = new ExplorePicker($('#explore'), {
    game, themeIcons,
    onPick: (bi, bj, theme) => {
      if (!commands.explore(bi, bj, theme)) return;
      const B = game.world.territorySize * 3;
      camera.centerOn(bi * B + B / 2, bj * B + B / 2);
    },
  });
  const explore = (bi, bj) => { if (tutorial.active) return blocked(); sound.play('pick'); explorePicker.show(bi, bj); };
  const renderer = new Renderer({ canvas, camera, game, view, effects, tutorial, onUnlock: unlock, onExplore: explore });
  const tip = new CursorTip($('#cursor-tip'));
  const goalBanner = new GoalBanner($('#goal'), game.goals);
  let resetting = false;
  const reset = () => { if (!confirm('정말 처음부터 다시 할까요? 저장된 진행이 모두 지워져요.')) return; resetting = true; repo.clear(); location.reload(); };
  const help = new HelpModal($('#help'), { onReset: reset });
  const skillTree = new SkillTreeModal($('#skills'), {
    skills: game.skills, themeIcons,
    onLearn: id => {
      if (tutorial.active && !tutorial.allowsUi(`skill:${id}`)) { notify('지금은 반짝이는 기술을 배워 주세요', 'warn'); return; }
      const r = game.skills.learn(id);
      if (!r.ok) { notify(r.reason, 'bad'); return; }
      sound.play('levelup'); notify(`기술 「${r.skill.name}」: ${r.lines.join(' · ')}`, 'good');
      speedBar.render();
    },
  });
  const toggleSkills = force => { if (tutorial.active && !tutorial.allowsSkills()) return blocked(); menuUi.close(); skillTree.toggle(force); sound.play('pick'); if (skillTree.open) events.emit('skills:opened'); };

  const refreshUi = () => {
    document.body.classList.toggle('daytime', game.cycle.isDay);
    infoDock.render(); sidePanel.render(); overlay.render(); speedBar.render(); dayBar.render();
    dock.update({ tool: view.tool.id, locked: locked(), points: game.skills.points, learnable: game.skills.anyLearnable(), skillsOpen: skillTree.open });
  };
  const setTool = id => {
    if (!tutorial.allowsTool(id)) return blocked();
    if (game.cycle.isDay && (id === 'track' || id === 'demolish')) { notify('낮에는 열차가 달리는 중이에요 — 선로·철거는 밤에 해요', 'warn'); return; }
    if (view.tool.id === id && id !== 'select') id = 'select'; // 같은 버튼 다시 누르면 선택으로
    menuUi.close();
    view.setTool(tools[id]); sound.play(id === 'select' ? 'click' : 'pick'); refreshUi();
  };
  const undo = () => { if (!tutorial.allowsUndo()) return blocked(); if (game.undo.canUndo) { commands.undoLast(); sound.play('whoosh'); } };
  const togglePanel = force => { if (tutorial.active) return blocked(); menuUi.close(); sidePanel.toggle(force); sound.play(sidePanel.open ? 'pick' : 'whoosh'); };
  const setSpeed = v => {
    const c = game.clock;
    if (v === 0) c.paused = !c.paused;
    else if (speedBar.locked(v)) { notify(`${v}× 속도는 기술 「${v === 3 ? '급행 운행' : '특급 운행'}」을 배우면 쓸 수 있어요`, 'warn'); return; }
    else { c.paused = false; c.speed = v; }
    speedBar.render(); sound.play('click'); events.emit('speed:changed', c.paused ? 0 : v);
  };
  // 메뉴에서 저장소를 고르면: 놓을 자리·방향을 정하는 모드 (R: 회전, 클릭: 놓기)
  const placeDepot = tile => {
    if (!tutorial.allowsBuild('depot')) return blocked();
    tools.build.setType('depot'); view.setTool(tools.build); sound.play('pick');
    notify('저장소: R로 방향을 돌리고 놓을 자리를 클릭하세요 (Esc: 취소)', 'info');
  };
  events.on('building:built', b => { if (view.tool.id === 'build' && b.type === tools.build.type) view.setTool(tools.select); });

  const infoBar = new InfoBar($('#infobar'), { game, onSkills: () => toggleSkills() });
  const startDay = () => {
    if (tutorial.active && !tutorial.allowsUi('day:start')) return blocked();
    if (dayReport.open) dayReport.toggle(false);
    if (!game.cycle.startDay()) return;
    menuUi.close(); view.select(null); if (view.tool.id !== 'select') view.setTool(tools.select);
    sound.play('train'); refreshUi();
  };
  const dayBar = new DayBar($('#daybar'), { game, onStart: startDay });
  const dayReport = new DayReport($('#report'), { onClose: () => { events.emit('report:closed'); refreshUi(); } });
  const speedBar = new SpeedBar($('#speedbar'), { game, onSpeed: setSpeed });
  const dock = new ToolDock($('#dock'), { onTool: setTool, onSkills: () => toggleSkills() });
  const routeList = new RouteList($('#sidepanel'), { game, view, camera });
  const sidePanel = new SidePanel($('#sidepanel'), { game, routeList, sound, onUndo: undo, onHelp: () => help.toggle(), onReset: reset });
  const infoDock = new InfoDock($('#infodock'), { view });
  infoDock.attach(new Inspector($('#infodock'), { game, commands, view }));
  const menuUi = new ContextMenu($('#ctxmenu'), { game, commands, view, thumbnails, themeIcons, tutorial, sound, notify, onDepot: placeDepot });
  toolCtx.menu = menuUi;
  const overlay = new TutorialOverlay($('#tutorial'), {
    tutorial,
    onSkip: () => { tutorial.skip(); notify('튜토리얼을 건너뛰었어요. 설정(Tab)에서 조작 방법을 볼 수 있어요', 'info'); },
    onButton: () => { sound.play('pick'); tutorial.next(); },
  });

  const input = new InputController({
    canvas, camera, world: game.world, view, tip, hitTest: (x, y) => renderer.hitTest(x, y),
    onKey: e => {
      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && k === 'z') { undo(); return true; }
      const toolKeys = { 1: 'select', 2: 'track', 3: 'demolish' };
      if (toolKeys[k]) { setTool(toolKeys[k]); return true; }
      if (k === 'tab') { togglePanel(); return true; }
      if (k === 'k') { toggleSkills(); return true; }
      if (k === 'm') { if (tutorial.active) { blocked(); return true; } menuUi.close(); document.body.classList.toggle('viewer'); sound.play(document.body.classList.contains('viewer') ? 'whoosh' : 'pick'); return true; }
      if (k === 'r' && view.tool.id === 'build' && tools.build.rotate()) { sound.play('click'); return true; }
      if (k === 'escape') {
        if (explorePicker.open) explorePicker.toggle(false);
        else if (help.open) help.toggle(false);
        else if (skillTree.open) skillTree.toggle(false);
        else if (menuUi.open) menuUi.close();
        else if (!view.tool.cancel()) {
          if (view.selection) view.select(null);
          else if (view.tool.id !== 'select') view.setTool(tools.select);
          else if (sidePanel.open) sidePanel.toggle(false);
        }
        refreshUi();
        return true;
      }
      if (k === ' ') { if (game.cycle.isNight) startDay(); else setSpeed(0); return true; }
      if (k === 'h' || k === '?') { help.toggle(); return true; }
      if (k === '+' || k === '=') { camera.zoomAt(camera.width / 2, camera.height / 2, 1.15); return true; }
      if (k === '-') { camera.zoomAt(camera.width / 2, camera.height / 2, 1 / 1.15); return true; }
      return false;
    },
  });
  // 지도를 움직이면 칸 메뉴는 닫는다
  canvas.addEventListener('wheel', () => menuUi.close(), { passive: true });

  // ── 이벤트 → 게임 주스 (화면 연출 + 소리) ──
  const center = b => b.center;
  const screenCenterWorld = () => camera.toWorld(camera.width / 2, camera.height * 0.35);
  const juice = (name, fn) => events.on(name, p => { if (!quiet) fn(p); });
  juice('income', ({ amount, building }) => {
    const [i, j] = center(building);
    effects.coins(i, j, Math.min(10, 3 + Math.round(amount / 6)));
    effects.text(`+${formatGold(amount)}G`, i + 0.4, j - 0.4);
    sound.play('coin');
  });
  let lastGold = game.wallet.gold;
  juice('gold:changed', g => { if (g !== lastGold) infoBar.bump(g > lastGold ? 'up' : 'down'); lastGold = g; });
  juice('building:built', b => { effects.spawn(b); const [i, j] = center(b); effects.dust(i, j, 14); effects.ring(i, j, '#EADFC6'); sound.play('build'); });
  juice('building:removed', b => { const [i, j] = center(b); effects.dust(i, j, 16); sound.play('remove'); });
  juice('building:upgraded', b => { effects.spawn(b); const [i, j] = center(b); effects.ring(i, j); effects.sparkle(i, j); sound.play('levelup'); });
  juice('track:laid', ({ path }) => { effects.flash(path); path.forEach(t => effects.sparkle(t.i + 0.5, t.j + 0.5)); sound.play('track'); });
  juice('track:removed', ({ tiles }) => { tiles.slice(0, 12).forEach(t => effects.dust(t.i + 0.5, t.j + 0.5, 5)); sound.play('remove'); });
  juice('train:added', ({ route, train }) => { const [i, j] = route.hub.center; effects.ring(i, j, train.def.body); sound.play('train'); });
  juice('territory:unlocked', T => {
    const newTheme = game.world.territories.filter(x => x.owned && x.type === T.type).length === 1; const S = game.world.territorySize; effects.ring(T.ti * S + S / 2, T.tj * S + S / 2); const [x, y] = iso(T.ti * S + S / 2, T.tj * S + S / 2); effects.confetti(x, y, 30); sound.play('fanfare'); notify(newTheme ? `새 구역 「${T.name}」 개척! 열차 보유 한도 +${RULES.fleetPerTerritory + RULES.fleetPerTheme}대` : `영토 해금! 열차 보유 한도 +${RULES.fleetPerTerritory}대`, 'good');
    const unlocked = newTheme ? BUILD_MENU.filter(k => BUILDINGS[k].theme === T.type).map(k => BUILDINGS[k].name) : [];
    if (unlocked.length) notify(`새 건물: ${unlocked.join(', ')} — 자원·선로 칸을 누르면 지을 수 있어요`, 'good');
    if (newTheme) notify(`기술에 「${T.name}」 가지가 열렸어요 (K)`, 'good');
  });
  juice('block:explored', ({ bi, bj, theme }) => {
    const B = game.world.territorySize * 3, [x, y] = iso(bi * B + B / 2, bj * B + B / 2);
    effects.confetti(x, y, 50); sound.play('fanfare');
    notify(`${game.expansion.direction(bi, bj)}에 「${THEMES[theme].name}」 구역이 생겼어요! 맞닿은 땅부터 하나씩 사 보세요`, 'good');
  });
  juice('terrain:cleared', t => { effects.dust(t.i + 0.5, t.j + 0.5, 18); effects.ring(t.i + 0.5, t.j + 0.5, '#EADFC6'); sound.play('build'); });
  events.on('day:started', d => { notify(`☀ ${d}일차 아침! 열차가 출발해요`, 'good'); renderer.dawn = 1; });
  events.on('day:ended', r => { sound.play('fanfare'); menuUi.close(); if (view.tool.id !== 'select') view.setTool(tools.select); dayReport.show(r); refreshUi(); save(); });
  juice('skills:branch', () => notify('기본 기술을 모두 배웠어요! 「숲」 가지가 열렸어요', 'good'));
  juice('city:levelup', c => {
    effects.ring(c.anchor.i + 1, c.anchor.j + 1); const [x, y] = iso(c.anchor.i + 1, c.anchor.j + 1, 60); effects.confetti(x, y, 30);
    sound.play('levelup'); notify(`${c.name} 레벨 ${c.cityLevel + 1}! 판매가 +15%`, 'good');
  });
  juice('goal:completed', g => { const [x, y] = screenCenterWorld(); effects.confetti(x, y, 50); sound.play('fanfare'); notify(`목표 달성: ${g.text}`, 'good'); });
  events.on('trains:refunded', ({ count, refund }) => notify(`노선이 바뀌어 열차 ${count}대를 회수했어요 (+${formatGold(refund)}G)`, 'warn'));
  events.on('selection:changed', () => {
    // 튜토리얼 중에는 정보 창이 지도를 가리지 않게 (선로를 깔면 자동으로 노선이 선택되는 것 포함)
    if (tutorial.active && view.selection) { view.select(null); return; }
    if (view.selection) menuUi.close(); refreshUi();
  });
  events.on('tool:changed', () => refreshUi());
  events.on('tutorial:changed', () => {
    const st = tutorial.step;
    if (st && st.tools && !st.tools.includes(view.tool.id)) view.setTool(tools.select);
    // 지도에서 해야 할 단계는 그 자리로 카메라를 옮긴다
    const focus = st && (st.map === 'mine' ? tutorial.mineTile : st.map === 'smelter' ? tutorial.smelterTile : st.map ? tutorial.pathTiles[5] : null);
    if (focus) camera.centerOn(focus.i + 0.5, focus.j + 0.5);
    if (st && st.id === 'pan') panFrom = [camera.x, camera.y];
    refreshUi(); if (tutorial.active) sound.play('pick');
  });
  let panFrom = null;
  events.on('menu:opened', () => overlay.render());
  events.on('menu:page', () => overlay.render());
  events.on('tutorial:finished', ({ bonus }) => {
    const [x, y] = screenCenterWorld(); effects.confetti(x, y, 70); sound.play('fanfare');
    if (bonus) notify(`튜토리얼 완료! 보너스 +${bonus}G`, 'good');
    goalBanner.render();
  });

  // ── 저장 / 불러오기 (턴제: 꺼 둔 동안은 시간이 흐르지 않는다) ──
  const save = () => { if (!resetting) repo.save(serializer.serialize(game)); };
  const savedAt = serializer.restore(game, repo.load());
  if (PREVIEW) {
    THEME_LAYOUT.forEach((row, bj) => row.forEach((theme, bi) => { if (!game.world.blockTheme(bi, bj)) game.expansion.restore([[bi, bj, theme]]); }));
    for (const T of game.world.territories) T.owned = true;
    game.skills.freeAll = true;
    game.wallet.set(99999); game.routes.recompute();
    renderer.preview = true; camera.minZoom = 0.08;
    document.body.classList.add('preview');
  } else if (!savedAt) { game.routes.recompute(); tutorial.start(); }
  const S = game.world.territorySize;
  camera.centerOn(START_TERRITORY.ti * S + S / 2, START_TERRITORY.tj * S + S / 2);
  const fitAll = () => { const n = game.world.size; camera.centerOn(n / 2, n / 2); camera.zoom = Math.min(camera.width / (n * 64 + 120), camera.height / (n * 32 + 160)); };
  lastGold = game.wallet.gold; infoBar.shown = lastGold;
  window.addEventListener('beforeunload', save);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

  // ── 레이아웃: 지도가 창 전체, UI는 그 위에 뜬다 ──
  const layout = () => {
    renderer.resize(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1);
    overlay.render();
  };
  window.addEventListener('resize', layout);
  layout();
  if (PREVIEW) fitAll();

  // ── 프레임 루프: 다음 프레임을 먼저 예약하고, 한 프레임의 오류가 게임 전체를 멈추지 않게 한다 ──
  let lastEarned = game.skills.earned();
  let last = performance.now(), lastWall = Date.now(), uiAcc = 0, saveAcc = 0, errors = 0;
  const frame = now => {
    requestAnimationFrame(frame);
    try {
      const wall = Date.now(), gap = (wall - lastWall) / 1000; lastWall = wall;
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      game.simulation.frame(dt);
      input.update(dt);
      effects.update(dt);
      if (!game.clock.paused) renderer.emitSmoke(dt * game.clock.speed ** 0.5);
      renderer.draw(game.clock.now);
      infoBar.update(dt);
      uiAcc += dt; saveAcc += dt;
      if (uiAcc > 0.25) {
        uiAcc = 0; refreshUi(); input.refreshTip();
        if (panFrom && tutorial.step && tutorial.step.id === 'pan' && Math.hypot(camera.x - panFrom[0], camera.y - panFrom[1]) * camera.zoom > 120) { panFrom = null; events.emit('camera:panned'); }
        goalBanner.render(); if (tutorial.active) $('#goal').hidden = true;
        const earned = game.skills.earned();
        if (earned > lastEarned && !tutorial.active) notify(`기술 포인트 +${earned - lastEarned} — 기술(K)에서 강화를 배워 보세요`, 'good');
        if (!tutorial.active) lastEarned = earned;
        if (skillTree.open) skillTree.render();
      }
      if (saveAcc > RULES.autosaveSec) { saveAcc = 0; save(); }
    } catch (err) {
      errors++;
      console.error(err);
      if (errors === 1) notify('작은 오류가 있었지만 계속 진행할게요', 'warn');
      view.select(null);
    }
  };
  refreshUi(); goalBanner.render(); if (tutorial.active) $('#goal').hidden = true;
  requestAnimationFrame(frame);
  return { game, view, commands, tools, camera, save, tutorial, effects, renderer, menu: menuUi, config: { BUILDINGS, CARGO } };
}

window.__trainGame = boot();
