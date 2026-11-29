// 컴포지션 루트: 모든 객체를 만들고 연결하는 유일한 곳 (DIP — 다른 모듈은 구체 생성 대신 주입받는다).
import { RULES, START_TERRITORY, MAP, BUILD_MENU, BUILDINGS, CARGO, THEMES, THEME_LAYOUT, roleOf, TRAIN_LOOK, dateText, ERAS } from './core/config.js';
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
import { EraService } from './services/eraService.js';
import { wireFeedback } from './ui/feedback.js';
import { portsFor } from './app/ports.js';
import { ResearchState, bindResearch, bindBuildCount, bindExtraFx } from './core/skills.js';
import { ProductionStats, bindStats } from './core/stats.js';
import { ShippingSystem } from './systems/shipping.js';
import { ExpansionService } from './services/expansionService.js';
import { TerrainService } from './services/terrainService.js';
import { GoalService } from './services/goalService.js';
import { UndoService } from './services/undoService.js';
import { TutorialService } from './services/tutorialService.js';
import { SkillService } from './services/skillService.js';
import { DayCycle } from './services/dayCycle.js';
import { AuditService } from './services/auditService.js';
import { SkillTreeModal } from './ui/skillTree.js';
import { MODS, themeOfBuilding } from './core/skills.js';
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
import { DayBar, ConfirmDialog } from './ui/dayUi.js';
import { Sound } from './ui/sound.js';
import { Music } from './ui/music.js';
import { Celebration } from './ui/celebrate.js';
import { projectRewards, PROJECT_RULES } from './core/projects.js';
import { TutorialOverlay } from './ui/tutorialOverlay.js';
import { Inspector } from './ui/inspector.js';
import { RouteList, GoalBanner, CursorTip, HelpModal, SettingsMenu } from './ui/panels.js';
import { $, icon } from './ui/dom.js';


function createGame(events) {
  // 한 판의 공유 상태는 여기서 만들고 묶는다 (DIP: 모듈이 스스로 만들지 않음)
  const research = new ResearchState(), stats = new ProductionStats();
  bindResearch(research); bindStats(stats);
  const clock = new Clock();
  const registry = new BuildingRegistry();
  bindBuildCount(type => registry.all().filter(b => b.type === type).length);
  bindExtraFx(() => registry.all().filter(b => b.kind === 'facility').map(b => b.fxAt()));
  const factory = new BuildingFactory();
  const generator = new MapGenerator(factory, registry, MAP.SEED);
  const world = generator.generate();
  const network = new TrackNetwork(world);
  const wallet = new Wallet(events, RULES.startGold);
  const routes = new RouteSystem({ world, builder: new RouteBuilder(world, network), registry, events, clock });
  const income = new IncomeTracker(clock);
  const undo = new UndoService(events);
  // 시대·하루는 다른 서비스가 기대므로 먼저 만든다 (생성자 주입)
  const cycle = new DayCycle({ events, wallet, registry, routes, world, income });
  const eras = new EraService({ events, cycle, world, generator, routes, registry });
  const services = {
    build: new BuildService({ factory, registry, wallet, events, world, eras }),
    track: new TrackService({ network, routes, registry, wallet, events }),
    route: new RouteService({ routes, events }),
    train: new TrainService({ routes, wallet, events, world }),
    territory: new TerritoryService({ world, registry, events }),
  };
  const goals = new GoalService({ events, registry, routes, world });
  const skills = new SkillService({ events, world, registry, eras });
  const expansion = new ExpansionService({ world, generator, events });
  const terrainService = new TerrainService({ world });
  services.expansion = expansion; services.terrain = terrainService; services.skills = skills;
  const audit = new AuditService({ events, registry });
  services.eras = eras;
  const shipping = new ShippingSystem({ registry });
  const simulation = new Simulation({ clock, registry, routes, income, wallet, events, cycle, shipping });
  const planner = new TrackPlanner(world, network);
  const tutorial = new TutorialService({ events, world, network, planner, wallet });
  return { events, clock, registry, factory, world, network, wallet, routes, income, undo, services, goals, skills, simulation, generator, shipping,
    territories: services.territory, planner, tutorial, expansion, terrainService, cycle, audit, eras };
}

function boot() {
  const events = new EventBus();
  const game = createGame(events);
  const tutorial = game.tutorial;
  // 미리보기 모드: 전 영토 개방·저장 안 함 (preview.html 또는 ?preview)
  const PREVIEW = !!window.__TRAIN_PREVIEW || new URLSearchParams(location.search).has('preview');
  const repo = PREVIEW ? new MemoryRepository() : new LocalStorageRepository('train-loop-save');
  const ports = portsFor(game); // 화면마다 좁은 창구 (ISP)
  const serializer = new GameSerializer();
  const view = new ViewState(events);
  const camera = new Camera();
  const sound = new Sound();
  const music = new Music(); // 게임 시계와 무관 — 배속·일시정지·낮밤 영향 없음
  const effects = new Effects();
  const celebrate = new Celebration($('#celebrate'));
  const toasts = new Toasts($('#toasts'));
  let quiet = false; // 오프라인 정산 중에는 연출·알림 생략
  const notify = (text, tone) => { if (quiet) return; toasts.show(text, tone); if (tone === 'bad') sound.play('error'); };
  const commands = new Commands({ services: game.services, registry: game.registry, routes: game.routes, undo: game.undo, notify, view });

  const themeIcons = themeIconUrls();
  const thumbnails = buildingThumbnails(BUILD_MENU);
  const menu = { close() {}, openAt() {}, open: false }; // 아래에서 ContextMenu로 바꿔 낀다 (도구가 먼저 만들어지므로)
  const toolCtx = { game, commands, view, notify, camera, tutorial, menu: null };
  const tools = { select: new SelectTool(toolCtx), track: new TrackTool(toolCtx), build: new BuildTool(toolCtx), demolish: new DemolishTool(toolCtx) };
  view.setTool(tools.select);

  // ── 튜토리얼이 막는 행동 (가벼운 강제) ──
  const blocked = () => { notify('지금은 안내 카드를 따라 해 주세요', 'warn'); sound.play('error'); };
  const locked = () => tutorial.active ? { tool: id => tutorial.allowsTool(id), build: t => tutorial.allowsBuild(t), train: t => tutorial.allowsTrain(t), routes: false, undo: false } : null;

  const canvas = $('#map');
  const unlock = T => { if (tutorial.active) return blocked(); commands.unlock(T); };
  const explorePicker = new ExplorePicker($('#explore'), {
    game: ports.explorePicker, themeIcons,
    onPick: (bi, bj, theme) => {
      if (!commands.explore(bi, bj, theme)) return;
      const B = game.world.territorySize * 3;
      camera.centerOn(bi * B + B / 2, bj * B + B / 2);
    },
  });
  const explore = (bi, bj) => { if (tutorial.active) return blocked(); sound.play('pick'); explorePicker.show(bi, bj); };
  const renderer = new Renderer({ canvas, camera, game: ports.renderer, view, effects, tutorial, onUnlock: unlock, onExplore: explore });
  const tip = new CursorTip($('#cursor-tip'));
  const viewContinent = () => { const [i, j] = camera.toPlane(camera.width / 2, camera.height / 2), t = game.world.tileAt(Math.round(i), Math.round(j)); return t && t.territory ? game.world.continentOf(t.territory) : 0; };
  const goalBanner = new GoalBanner($('#goal'), game.goals, c => { if (tutorial.active) return; view.select({ kind: 'building', ref: c }); camera.centerOn(...c.center); }, viewContinent);
  let resetting = false;
  const confirmDlg = new ConfirmDialog($('#confirm'));
  // 처음부터: 브라우저 confirm 대신 게임 안 확인 창 (아티팩트 안에서는 confirm이 막혀 늘 '취소'가 됨)
  const reset = () => confirmDlg.ask({ title: '처음부터 다시 하기', text: '저장된 진행이 모두 지워지고 1927년 1월 1일부터 다시 시작해요. 되돌릴 수 없어요.', yes: '처음부터 시작', danger: true }, () => {
    resetting = true; repo.clear();
    try { location.reload(); } catch (e) { /* 새로고침이 막힌 환경 */ }
  });
  const help = new HelpModal($('#help'), { onReset: reset });
  const advanceEra = () => { if (commands.advanceEra()) skillTree.toggle(false); };
  const skillTree = new SkillTreeModal($('#skills'), {
    eraGate: () => game.eras.gate(game.skills), onEra: () => advanceEra(),
    skills: game.skills,
    onBlocked: msg => { notify(msg, 'warn'); sound.play('error'); },
    onLearn: id => {
      
      const r = game.skills.learn(id);
      if (!r.ok) { notify(r.reason, 'bad'); return; }
      sound.play('levelup'); celebrate.show({ kind: 'skill', icon: icon('flask'), title: `연구 완료 「${r.skill.name}」`, chips: r.lines });
      skillTree.flash && skillTree.flash(id);
      speedBar.render();
    },
  });
  const toggleSkills = force => { if (tutorial.active && !tutorial.allowsSkills()) return blocked(); menuUi.close(); skillTree.toggle(force); sound.play('pick'); if (skillTree.open) events.emit('skills:opened'); };

  const refreshUi = () => {
    game.audit.refresh();
    infoDock.render(); sidePanel.render(); overlay.render(); speedBar.render(); dayBar.render();
    dock.update({ tool: view.tool.id, locked: locked(), points: game.skills.points, learnable: game.skills.anyLearnable(), skillsOpen: skillTree.open, canUndo: game.undo.canUndo });
  };
  const setTool = id => {
    if (!tutorial.allowsTool(id)) return blocked();
    if (view.tool.id === id && id !== 'select') id = 'select'; // 같은 버튼 다시 누르면 선택으로
    menuUi.close();
    view.setTool(tools[id]); sound.play(id === 'select' ? 'click' : 'pick'); refreshUi();
  };
  const undo = () => { if (!tutorial.allowsUndo()) return blocked(); if (game.undo.canUndo) { commands.undoLast(); sound.play('whoosh'); } };
  const togglePanel = force => { if (tutorial.active) return blocked(); menuUi.close(); sidePanel.toggle(force); sound.play(sidePanel.open ? 'pick' : 'whoosh'); };
  const setSpeed = v => {
    const c = game.clock;
    if (v === 0) c.paused = !c.paused;
    else { c.paused = false; c.speed = v; }
    speedBar.render(); sound.play('click'); events.emit('speed:changed', c.paused ? 0 : v);
  };
  // 메뉴에서 저장소를 고르면: 놓을 자리·방향을 정하는 모드 (R: 회전, 클릭: 놓기)
  const placeDepot = (tile, type = 'depot') => {
    if (!tutorial.allowsBuild(type)) return blocked();
    tools.build.setType(type); view.setTool(tools.build); sound.play('pick');
    notify(`${BUILDINGS[type].name}: R로 방향을 돌리고 놓을 자리를 클릭하세요 (Esc: 취소)`, 'info');
  };
  events.on('building:built', b => { if (view.tool.id === 'build' && b.type === tools.build.type) view.setTool(tools.select); });
  for (const ev of ['building:built', 'building:upgraded', 'building:removed']) events.on(ev, b => { if (b && b.kind === 'facility') game.skills.reapply(); });

  const infoBar = new InfoBar($('#infobar'), { game: ports.infoBar, onSkills: () => toggleSkills() });
  const dayBar = new DayBar($('#daybar'), { game: ports.dayBar, onContinent: n => { const [ci, cj] = game.world.continentCenter(n); camera.centerOn(ci, cj); sound.play('pick'); } }); // v5.0 낮밤 시계 (연출만)
  const gotoBuilding = b => { if (tutorial.active) return; camera.centerOn(...b.center); view.select({ kind: 'building', ref: b }); };
  const speedBar = new SpeedBar($('#speedbar'), { game: ports.speedBar, onSpeed: setSpeed });
  const dock = new ToolDock($('#dock'), { onTool: setTool, onSkills: () => toggleSkills(), onUndo: undo });
  const routeList = new RouteList($('#sidepanel'), { game: ports.routeList, view, camera });
  const sidePanel = new SidePanel($('#sidepanel'), { game: ports.sidePanel, routeList, sound, onUndo: undo });
  const settings = new SettingsMenu($('#settings'), { game: ports.settings, sound, music, onHelp: () => help.toggle(true), onReset: reset, onToggle: () => { speedBar.render(); refreshUi(); } });
  const infoDock = new InfoDock($('#infodock'), { view });
  infoDock.attach(new Inspector($('#infodock'), { game: ports.inspector, commands, view, onTrains: r => menuUi.openRoute(r) }));
  const focusOn = (i, j) => { // 지도 카메라를 (i, j)로 부드럽게 옮긴다
    const [tx, ty] = iso(i, j), fx = camera.x, fy = camera.y, t0 = performance.now();
    const step = now => { const k = Math.min(1, (now - t0) / 280), e = 1 - Math.pow(1 - k, 3); camera.x = fx + (tx - fx) * e; camera.y = fy + (ty - fy) * e; if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  const menuUi = new ContextMenu($('#ctxmenu'), { game: ports.contextMenu, commands, view, thumbnails, themeIcons, tutorial, sound, notify, onDepot: placeDepot, onFocus: focusOn });
  toolCtx.menu = menuUi;
  const overlay = new TutorialOverlay($('#tutorial'), {
    tutorial,
    onSkip: () => { tutorial.skip(); notify('튜토리얼을 건너뛰었어요. 조작 방법은 H, 설정은 Esc', 'info'); },
    onButton: () => { sound.play('pick'); tutorial.next(); },
  });

  const input = new InputController({
    canvas, camera, world: game.world, view, tip, hitTest: (x, y) => renderer.hitTest(x, y),
    onKey: e => {
      const k = e.key.toLowerCase();
      if (settings.open && k !== 'escape') return true; // 설정 창이 떠 있으면 다른 단축키는 막음
      if ((e.ctrlKey || e.metaKey) && k === 'z') { undo(); return true; }
      const toolKeys = { 1: 'select', 2: 'track', 3: 'demolish' };
      if (toolKeys[k]) { setTool(toolKeys[k]); return true; }
      if (k === 'tab') { togglePanel(); return true; }
      if (k === 'k') { toggleSkills(); return true; }
      if (k === 'm') { if (tutorial.active) { blocked(); return true; } menuUi.close(); document.body.classList.toggle('viewer'); sound.play(document.body.classList.contains('viewer') ? 'whoosh' : 'pick'); return true; }
      if (k === 'r' && view.tool.id === 'build' && tools.build.rotate()) { sound.play('click'); return true; }
      if (k === 'escape') {
        if (confirmDlg.open) confirmDlg.toggle(false);
        else if (settings.open) settings.toggle(false);
        else if (explorePicker.open) explorePicker.toggle(false);
        else if (help.open) help.toggle(false);
        else if (skillTree.open) skillTree.toggle(false);
        else if (menuUi.open) menuUi.close();
        else if (!view.tool.cancel()) {
          if (view.selection) view.select(null);
          else if (view.tool.id !== 'select') view.setTool(tools.select);
          else if (sidePanel.open) sidePanel.toggle(false);
          else if (document.body.classList.contains('viewer')) document.body.classList.remove('viewer');
          else { menuUi.close(); settings.toggle(true); sound.play('pick'); } // 닫을 게 없으면 설정
        }
        refreshUi();
        return true;
      }
      if (k === ' ') { setSpeed(0); return true; }
      if (k === 'h' || k === '?') { help.toggle(); return true; }
      if (k === '+' || k === '=') { camera.zoomAt(camera.width / 2, camera.height / 2, 1.15); return true; }
      if (k === '-') { camera.zoomAt(camera.width / 2, camera.height / 2, 1 / 1.15); return true; }
      return false;
    },
  });
  // 지도를 움직이면 칸 메뉴는 닫는다
  canvas.addEventListener('wheel', () => menuUi.close(), { passive: true });

  // ── 이벤트 → 게임 주스 (화면 연출 + 소리): ui/feedback.js ──
  const feedback = wireFeedback({ events, game: ports.feedback, camera, effects, sound, celebrate, notify, infoBar, refreshUi, isQuiet: () => quiet, goalBanner });
  events.on('trains:refunded', ({ count, refund }) => notify(`노선이 바뀌어 넘친 화물칸을 회수했어요 (+${formatGold(refund)}G)`, 'warn'));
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


  // ── 저장 / 불러오기 (턴제: 꺼 둔 동안은 시간이 흐르지 않는다) ──
  const save = () => { if (!resetting) repo.save(serializer.serialize(game)); };
  const savedAt = serializer.restore(game, repo.load());
  if (PREVIEW) {
    THEME_LAYOUT.forEach((row, bj) => row.forEach((theme, bi) => { if (theme && !game.world.blockTheme(bi, bj)) game.expansion.restore([[bi, bj, theme]]); }));
    // v6.6 미리보기: 강철 시대 + 광산 대륙도 전부 열린 상태로
    game.eras.jumpTo(2);
    const b2 = game.world.stride / 3;
    [['farm', 'coast', null], ['forest', null, 'desert'], [null, 'snow', null]].forEach((row, bj) => row.forEach((theme, bi) => { if (theme && !game.world.blockTheme(b2 + bi, bj)) game.expansion.restore([[b2 + bi, bj, theme]]); }));
    for (const T of game.world.territories) if (T.type) T.owned = true;
    game.skills.freeAll = true; game.services.build.unlockAll = true;
    game.wallet.set(99999); game.routes.recompute();
    renderer.preview = true; camera.minZoom = 0.08;
    document.body.classList.add('preview');
  } else if (!savedAt) { game.routes.recompute(); tutorial.start(); }
  const S = game.world.territorySize;
  camera.centerOn(START_TERRITORY.ti * S + S / 2, START_TERRITORY.tj * S + S / 2);
  const fitAll = () => { const w = game.world, S = w.territorySize, W = ((w.continentCount - 1) * w.stride + 9) * S, H = w.size; camera.centerOn(W / 2, H / 2); camera.zoom = Math.min(camera.width / ((W + H) * 32 + 120), camera.height / ((W + H) * 16 + 160)); };
  feedback.syncGold();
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
        if (earned > lastEarned && !tutorial.active) notify(`연구 포인트 +${earned - lastEarned} — 연구(K)에서 새 기능을 열어 보세요`, 'good');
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
  return { game, music, view, commands, tools, camera, save, tutorial, effects, renderer, menu: menuUi, config: { BUILDINGS, CARGO } };
}

window.__trainGame = boot();
