// 체험형 튜토리얼 진행. 단계마다 허용된 도구·건물·칸만 쓸 수 있게 하고(가벼운 강제), 도메인 이벤트로 완료를 판정한다.
// 화면 표시는 TutorialOverlay, 지도 강조는 Renderer가 이 서비스에 물어본다.
import { TUTORIAL, START_TERRITORY } from '../core/config.js';

export class TutorialService {
  constructor({ events, world, network, planner, wallet }) {
    Object.assign(this, { events, world, network, planner, wallet });
    this.index = 0; this.active = false;
    // 설정의 칸 좌표는 시작 영토 안의 로컬 좌표
    const S = world.territorySize, tile = ([i, j]) => world.tileAt(START_TERRITORY.ti * S + i, START_TERRITORY.tj * S + j);
    this.pathTiles = TUTORIAL.path.map(tile);
    this.mineTile = tile(TUTORIAL.mine);
    this.smelterTile = tile(TUTORIAL.smelter);
    const on = (name, fn) => events.on(name, p => { if (this.active) fn(p); });
    on('tool:changed', t => this.when('pickTrack', () => t.id === 'track'));
    on('track:laid', () => this.when('drawTrack', () => this.pathDone()));
    on('building:built', b => { this.when('placeMine', () => b.type === 'mine'); this.when('placeSmelter', () => b.type === 'smelter'); });
    on('train:added', ({ train }) => { this.when('pickTrain', () => train.type === 'raw'); this.when('pickProcessed', () => train.type === 'processed'); });
    on('cargo:sold', () => this.when('watch', () => true));
    on('skills:opened', () => this.when('openSkills', () => true));
    on('skills:changed', s => this.when('learnSpeed', () => s.id === 'core.speed'));
    on('speed:changed', v => this.when('useSpeed', () => v === 3));
    on('camera:panned', () => this.when('pan', () => true));
    on('day:started', d => { this.when('startDay', () => true); this.when('startDay2', () => true); });
    // 판매 전에 해가 지면 지켜보기도 함께 넘긴다
    on('day:ended', () => { this.when('watch', () => true); this.when('waitNight', () => true); });
    on('report:closed', () => this.when('readReport', () => true));
  }

  get step() { return this.active ? TUTORIAL.steps[this.index] : null; }
  get progress() { return { at: this.index + 1, total: TUTORIAL.steps.length }; }

  start() { this.active = true; this.index = 0; this.apply(); this.events.emit('tutorial:changed'); }
  restore(state) { if (!state || state.done) { this.active = false; return; } this.active = true; this.index = Math.min(state.index || 0, TUTORIAL.steps.length - 1); this.apply(); }
  state() { return { done: !this.active, index: this.index }; }

  when(id, cond) { if (this.step && this.step.id === id && cond()) this.next(); }

  next() {
    if (!this.active) return;
    if (this.index + 1 >= TUTORIAL.steps.length) return this.finish();
    this.index++;
    this.apply();
    this.events.emit('tutorial:changed');
  }

  finish() {
    this.planner.guide = null;
    const bonus = this.active && this.step && this.step.id === 'done' ? TUTORIAL.bonus : 0;
    this.active = false;
    this.planner.restrict = null;
    if (bonus) this.wallet.earn(bonus);
    this.events.emit('tutorial:finished', { bonus });
    this.events.emit('tutorial:changed');
  }

  skip() { this.active = false; this.planner.restrict = null; this.planner.guide = null; this.events.emit('tutorial:changed'); }

  // 단계 진입 시 준비
  apply() {
    const s = this.step;
    this.planner.restrict = s && s.id === 'drawTrack' ? new Set(this.pathTiles) : null;
    this.planner.guide = s && s.id === 'drawTrack' ? this.pathTiles : null; // 안내선 순서대로만 그려짐
    if (s && s.id === 'drawTrack' && this.pathDone()) this.next();
  }

  pathDone() {
    const p = this.pathTiles;
    for (let k = 0; k + 1 < p.length; k++) {
      const a = p[k], b = p[k + 1];
      const d = [0, 1, 2, 3].find(x => this.world.neighbor(a, x) === b);
      if (a.isHub ? !b.hasLink((d + 2) % 4) : !this.network.connected(a, d)) return false;
    }
    return true;
  }

  // ── 가벼운 강제 ──
  allowsTool(id) { const s = this.step; return !s || !s.tools || s.tools.includes(id) || id === 'select'; }
  allowsTrain(type) { const s = this.step; return !s || !s.trains || s.trains.includes(type); }
  allowsBuild(type) { const s = this.step; return !s || !s.builds || s.builds.includes(type); }
  allowsBuildAt(tile) {
    const s = this.step;
    if (!s) return true;
    if (s.id === 'placeMine') return tile === this.mineTile;
    if (s.id === 'placeSmelter') return tile === this.smelterTile;
    return true;
  }
  allowsDemolish() { return !this.active; }
  allowsSkills() { const s = this.step; return !s || !!s.skills; }
  // 메뉴·기술 창의 항목(data-ui)을 지금 눌러도 되나
  allowsUi(ui) { const s = this.step; return !s || (s.uis || []).includes(ui) || s.ui === ui; }
  // 지도 칸을 눌러 메뉴를 열어도 되나 (반짝이는 칸만)
  allowsMenuAt(tile) {
    const s = this.step;
    if (!s) return true;
    if (s.id === 'placeMine') return tile === this.mineTile;
    if (s.id === 'placeSmelter') return tile === this.smelterTile;
    if (s.id === 'pickTrain' || s.id === 'pickProcessed') return this.pathTiles.includes(tile) && !tile.isHub && tile.hasTrack;
    return false;
  }
  // 아직 잇지 않은 안내선 구간의 시작 칸
  nextPathTile() {
    const p = this.pathTiles;
    for (let k = 0; k + 1 < p.length; k++) if (!this.planner.linked(p[k], p[k + 1])) return p[k];
    return p[0];
  }
  allowsUndo() { return !this.active; }

  // 지도에 강조할 칸
  highlightTiles() {
    const s = this.step;
    if (!s || !s.map) return [];
    if (s.map === 'path' || s.map === 'route') return this.pathTiles.filter(t => !t.isHub);
    if (s.map === 'mine') return [this.mineTile];
    if (s.map === 'smelter') return [this.smelterTile];
    return [];
  }
  pathStart() { return this.pathTiles[0]; }
}
