// 컴포지션 루트: 모든 객체를 만들고 연결하는 유일한 곳 (DIP — 다른 모듈은 구체 생성 대신 주입받는다).
import { RULES, START_TERRITORY, MAP, BUILD_MENU, BUILDINGS, CARGO } from './core/config.js';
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
import { GoalService } from './services/goalService.js';
import { UndoService } from './services/undoService.js';
import { TutorialService } from './services/tutorialService.js';
import { SkillService } from './services/skillService.js';
import { SkillTreeModal } from './ui/skillTree.js';
import { MODS, effectText } from './core/skills.js';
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
import { SelectTool, TrackTool, BuildTool, TrainTool, DemolishTool } from './input/tools.js';
import { InputController } from './input/inputController.js';
import { Toasts } from './ui/toasts.js';
import { Sidebar, Flyout } from './ui/sidebar.js';
import { Sound } from './ui/sound.js';
import { TutorialOverlay } from './ui/tutorialOverlay.js';
import { Inspector } from './ui/inspector.js';
import { RouteList, GoalBanner, CursorTip, HelpModal } from './ui/panels.js';
import { $ } from './ui/dom.js';

const FLYOUT_WIDTH = 300, SIDEBAR_WIDTH = 236, GAP = 14, MARGIN = 16;

function createGame(events) {
  const clock = new Clock();
  const registry = new BuildingRegistry();
  const factory = new BuildingFactory();
  const world = new MapGenerator(factory, registry, MAP.SEED).generate();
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
  const simulation = new Simulation({ clock, registry, routes, income, wallet, events });
  const planner = new TrackPlanner(world, network);
  const tutorial = new TutorialService({ events, world, network, planner, wallet });
  return { events, clock, registry, factory, world, network, wallet, routes, income, undo, services, goals, skills, simulation,
    territories: services.territory, planner, tutorial };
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

  const toolCtx = { game, commands, view, notify, camera, tutorial };
  const tools = { select: new SelectTool(toolCtx), track: new TrackTool(toolCtx), build: new BuildTool(toolCtx), train: new TrainTool(toolCtx), demolish: new DemolishTool(toolCtx) };
  view.setTool(tools.select);

  // ── 튜토리얼이 막는 행동 (가벼운 강제) ──
  const blocked = () => { notify('지금은 안내 카드를 따라 해 주세요', 'warn'); sound.play('error'); };
  const locked = () => tutorial.active ? { tool: id => tutorial.allowsTool(id), build: t => tutorial.allowsBuild(t), train: t => tutorial.allowsTrain(t), routes: false, undo: false,
    focus: tutorial.step && tutorial.step.builds ? tutorial.step.builds[0] : null } : null;
  let routesOpen = false;

  const canvas = $('#map');
  const unlock = T => { if (tutorial.active) return blocked(); commands.unlock(T); };
  const renderer = new Renderer({ canvas, camera, game, view, effects, tutorial, onUnlock: unlock });
  const tip = new CursorTip($('#cursor-tip'));
  const goalBanner = new GoalBanner($('#goal'), game.goals);
  let resetting = false;
  const themeIcons = themeIconUrls();
  const help = new HelpModal($('#help'), { onReset: () => { resetting = true; repo.clear(); location.reload(); } });
  const skillTree = new SkillTreeModal($('#skills'), {
    skills: game.skills, themeIcons,
    onLearn: id => {
      const r = game.skills.learn(id);
      if (!r.ok) { notify(r.reason, 'bad'); return; }
      sound.play('levelup'); notify(`기술 「${r.skill.name}」: ${r.skill.effects.map(effectText).join(' · ')}`, 'good');
    },
  });
  const toggleSkills = force => { if (tutorial.active) return blocked(); skillTree.toggle(force); sound.play('pick'); };

  const refreshUi = () => { flyout.render({ routesOpen, locked: locked() }); overlay.render(); };
  const setTool = id => {
    if (!tutorial.allowsTool(id)) return blocked();
    if (view.tool.id === id && id !== 'select') id = 'select'; // 같은 버튼 다시 누르면 닫기
    if (id === 'build') routesOpen = false;
    view.setTool(tools[id]); sound.play(id === 'select' ? 'click' : 'pick'); refreshUi();
  };
  const undo = () => { if (!tutorial.allowsUndo()) return blocked(); if (game.undo.canUndo) { commands.undoLast(); sound.play('whoosh'); } };
  const toggleRoutes = () => {
    if (tutorial.active) return blocked();
    routesOpen = !routesOpen;
    if (routesOpen) { view.select(null); if (view.tool.id === 'build') view.setTool(tools.select); }
    sound.play('pick'); refreshUi();
  };
  const setSpeed = v => {
    const c = game.clock;
    if (v === 0) c.paused = !c.paused; else { c.paused = false; c.speed = v; }
    sidebar.renderSpeed(); sound.play('click');
  };
  const pick = type => {
    if (!tutorial.allowsBuild(type)) return blocked();
    tools.build.setType(type); sound.play('pick'); events.emit('build:picked', type); refreshUi();
  };
  const pickTrain = type => {
    if (!tutorial.allowsTrain(type)) return blocked();
    tools.train.setType(type); sound.play('pick'); events.emit('train:picked', type); refreshUi();
  };
  const closeFlyout = mode => {
    if (mode === 'build' || mode === 'train') view.setTool(tools.select);
    else if (mode === 'inspect') view.select(null);
    else routesOpen = false;
    sound.play('click'); refreshUi();
  };

  const sidebar = new Sidebar($('#sidebar'), { game, view, sound, onTool: setTool, onUndo: undo, onHelp: () => help.toggle(), onRoutes: toggleRoutes, onSkills: () => toggleSkills(), onSpeed: setSpeed });
  const flyout = new Flyout($('#flyout'), { game, view, tools, thumbnails: buildingThumbnails(BUILD_MENU), themeIcons, onPick: pick, onPickTrain: pickTrain, onClose: closeFlyout });
  const flyBody = $('#fly-body');
  flyout.attach({ inspector: new Inspector(flyBody, { game, commands, view }), routeList: new RouteList(flyBody, { game, view, camera }) });
  const overlay = new TutorialOverlay($('#tutorial'), {
    tutorial,
    onSkip: () => { tutorial.skip(); notify('튜토리얼을 건너뛰었어요. 도움말(H)에서 조작법을 볼 수 있어요', 'info'); },
    onButton: () => { sound.play('pick'); tutorial.next(); },
  });

  const input = new InputController({
    canvas, camera, world: game.world, view, tip, hitTest: (x, y) => renderer.hitTest(x, y),
    onKey: e => {
      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && k === 'z') { undo(); return true; }
      const toolKeys = { 1: 'select', 2: 'track', 3: 'build', 4: 'train', 5: 'demolish' };
      if (toolKeys[k]) { setTool(toolKeys[k]); return true; }
      if (k === 'r') { toggleRoutes(); return true; }
      if (k === 'k') { toggleSkills(); return true; }
      if (k === 'q' && view.tool.id === 'build' && tools.build.rotate()) { sound.play('click'); return true; }
      if (k === 'escape') {
        if (help.open) help.toggle(false);
        else if (skillTree.open) skillTree.toggle(false);
        else if (!view.tool.cancel()) {
          if (view.selection) view.select(null);
          else if (routesOpen) routesOpen = false;
          else if (view.tool.id !== 'select') view.setTool(tools.select);
          refreshUi();
        }
        return true;
      }
      if (k === ' ') { setSpeed(0); return true; }
      if (k === 'h' || k === '?') { help.toggle(); return true; }
      if (k === '+' || k === '=') { camera.zoomAt(camera.width / 2, camera.height / 2, 1.15); return true; }
      if (k === '-') { camera.zoomAt(camera.width / 2, camera.height / 2, 1 / 1.15); return true; }
      return false;
    },
  });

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
  juice('gold:changed', g => { if (g !== lastGold) sidebar.bump(g > lastGold ? 'up' : 'down'); lastGold = g; });
  juice('building:built', b => { effects.spawn(b); const [i, j] = center(b); effects.dust(i, j, 14); effects.ring(i, j, '#EADFC6'); sound.play('build'); });
  juice('building:removed', b => { const [i, j] = center(b); effects.dust(i, j, 16); sound.play('remove'); });
  juice('building:upgraded', b => { effects.spawn(b); const [i, j] = center(b); effects.ring(i, j); effects.sparkle(i, j); sound.play('levelup'); });
  juice('track:laid', ({ path }) => { effects.flash(path); path.forEach(t => effects.sparkle(t.i + 0.5, t.j + 0.5)); sound.play('track'); });
  juice('track:removed', ({ tiles }) => { tiles.slice(0, 12).forEach(t => effects.dust(t.i + 0.5, t.j + 0.5, 5)); sound.play('remove'); });
  juice('train:added', ({ route, train }) => { const [i, j] = route.hub.center; effects.ring(i, j, train.def.body); sound.play('train'); });
  juice('territory:unlocked', T => {
    const newTheme = game.world.territories.filter(x => x.owned && x.type === T.type).length === 1; const S = game.world.territorySize; effects.ring(T.ti * S + S / 2, T.tj * S + S / 2); const [x, y] = iso(T.ti * S + S / 2, T.tj * S + S / 2); effects.confetti(x, y, 30); sound.play('fanfare'); notify(newTheme ? `새 구역 「${T.name}」 개척! 열차 보유 한도 +${RULES.fleetPerTerritory + RULES.fleetPerTheme}대` : `영토 해금! 열차 보유 한도 +${RULES.fleetPerTerritory}대`, 'good');
    const unlocked = newTheme ? BUILD_MENU.filter(k => BUILDINGS[k].theme === T.type).map(k => BUILDINGS[k].name) : [];
    if (unlocked.length) notify(`새 건물: ${unlocked.join(', ')} — 건설 목록에 추가됐어요`, 'good');
  });
  juice('city:levelup', c => {
    effects.ring(c.anchor.i + 1, c.anchor.j + 1); const [x, y] = iso(c.anchor.i + 1, c.anchor.j + 1, 60); effects.confetti(x, y, 30);
    sound.play('levelup'); notify(`${c.name} 레벨 ${c.cityLevel + 1}! 판매가 +15%`, 'good');
  });
  juice('goal:completed', g => { const [x, y] = screenCenterWorld(); effects.confetti(x, y, 50); sound.play('fanfare'); notify(`목표 달성: ${g.text}`, 'good'); });
  events.on('trains:refunded', ({ count, refund }) => notify(`노선이 바뀌어 열차 ${count}대를 회수했어요 (+${formatGold(refund)}G)`, 'warn'));
  events.on('selection:changed', () => { if (view.selection) routesOpen = false; refreshUi(); });
  events.on('tool:changed', () => refreshUi());
  events.on('tutorial:changed', () => { refreshUi(); if (tutorial.active) sound.play('pick'); });
  events.on('tutorial:finished', ({ bonus }) => {
    const [x, y] = screenCenterWorld(); effects.confetti(x, y, 70); sound.play('fanfare');
    if (bonus) notify(`튜토리얼 완료! 보너스 +${bonus}G`, 'good');
    goalBanner.render();
  });

  // ── 저장 / 불러오기 / 오프라인 정산 ──
  const save = () => { if (!resetting) repo.save(serializer.serialize(game)); };
  const catchUp = (sec, welcome) => {
    sec = Math.min(sec, RULES.offlineCapSec + MODS.offlineHours * 3600);
    if (sec < 2) return;
    const before = game.wallet.gold;
    quiet = true; game.simulation.fastForward(sec); quiet = false;
    lastGold = game.wallet.gold;
    const got = game.wallet.gold - before;
    if (sec > 20 && got > 0) notify(`${welcome ? '다시 오셨네요! ' : ''}자리를 비운 ${formatDuration(sec)} 동안 +${formatGold(got)}G`, 'good');
  };
  const savedAt = serializer.restore(game, repo.load());
  if (PREVIEW) {
    for (const T of game.world.territories) T.owned = true;
    game.wallet.set(99999); game.routes.recompute();
    renderer.preview = true; camera.minZoom = 0.08;
    document.body.classList.add('preview');
  } else if (!savedAt) { game.routes.recompute(); tutorial.start(); }
  const S = game.world.territorySize;
  camera.centerOn(START_TERRITORY.ti * S + S / 2, START_TERRITORY.tj * S + S / 2);
  const fitAll = () => { const n = game.world.size; camera.centerOn(n / 2, n / 2); camera.zoom = Math.min(camera.width / (n * 64 + 120), camera.height / (n * 32 + 160)); };
  if (savedAt) catchUp((Date.now() - savedAt) / 1000, true);
  lastGold = game.wallet.gold; sidebar.shown = lastGold;
  window.addEventListener('beforeunload', save);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

  // ── 레이아웃: [보조 탭][카테고리][정사각형 지도] ──
  const layout = () => {
    const size = Math.max(420, Math.min(window.innerHeight - MARGIN * 2, window.innerWidth - MARGIN * 2 - FLYOUT_WIDTH - SIDEBAR_WIDTH - GAP * 2));
    document.documentElement.style.setProperty('--map', size + 'px');
    renderer.resize(size, size, window.devicePixelRatio || 1);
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
      if (gap > 2) catchUp(gap, false);
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      game.simulation.frame(dt);
      input.update(dt);
      effects.update(dt);
      if (!game.clock.paused) renderer.emitSmoke(dt * game.clock.speed ** 0.5);
      renderer.draw(game.clock.now);
      sidebar.update(dt, { routesOpen, locked: locked() });
      uiAcc += dt; saveAcc += dt;
      if (uiAcc > 0.25) {
        uiAcc = 0; refreshUi(); input.refreshTip();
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
  return { game, view, commands, tools, camera, save, tutorial, effects, config: { BUILDINGS, CARGO } };
}

window.__trainGame = boot();
