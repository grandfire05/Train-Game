import { euro } from '../core/josa.js';
// 구역 개척: 다 사 둔 구역과 가로·세로로 맞닿은 빈 구역에 방향을 고르고, 테마를 골라 땅을 만든다.
// 만든 구역의 영토는 지금처럼 하나씩 해금한다. 숲은 가운데 고정.
import { THEMES, THEME_ALIAS } from '../core/config.js';

// 화면에서 본 방향 이름 (지도 (0,0)이 화면 위쪽 꼭짓점)
const DIRS = { '-1,-1': '위', '1,1': '아래', '1,-1': '오른쪽', '-1,1': '왼쪽', '0,-1': '오른쪽 위', '-1,0': '왼쪽 위', '1,0': '오른쪽 아래', '0,1': '왼쪽 아래' };

export class ExpansionService {
  constructor({ world, generator, events }) { Object.assign(this, { world, generator, events }); }

  options() { return this.world.expandableBlocks().filter(o => this.themesLeft(o.bi).length); }
  canExplore(bi, bj) { return this.options().some(o => o.bi === bi && o.bj === bj); }
  // 그 구역이 있는 대륙에서 아직 안 쓴 테마 (대륙마다 테마는 한 번씩)
  themesLeft(bi = 0) { const used = this.world.usedThemes(this.world.continentOfBlock(bi)); return Object.keys(THEMES).filter(k => !used.has(k)); }
  direction(bi, bj) { const n = this.world.continentOfBlock(bi), c = (n - 1) * (this.world.stride / 3) + 1; return DIRS[`${bi - c},${bj - 1}`] || ''; }

  // 조사 붙인 방향: 위로 · 아래로 · 오른쪽으로
  directionTo(bi, bj) { const d = this.direction(bi, bj); return d + euro(d); }
  explore(bi, bj, theme) {
    if (!this.canExplore(bi, bj)) return { ok: false, reason: '맞닿은 구역의 땅을 모두 사야 이쪽으로 나아갈 수 있어요' };
    if (!THEMES[theme] || !this.themesLeft(bi).includes(theme)) return { ok: false, reason: '이미 고른 테마예요' };
    const towns = this.generator.exploreBlock(this.world, bi, bj, theme);
    this.events.emit('block:explored', { bi, bj, theme, towns });
    return { ok: true, theme };
  }

  // 저장: 가운데(숲)를 뺀 개척 구역 [bi, bj, 테마]
  serialize() {
    const out = [], w = this.world;
    for (let n = 1; n <= w.continentCount; n++) for (const [bi, bj] of w.continentBlocks(n)) {
      const t = w.blockTheme(bi, bj), center = bi === (n - 1) * (w.stride / 3) + 1 && bj === 1;
      if (t && !center) out.push([bi, bj, t]);
    }
    return out;
  }
  restore(list) {
    const used = new Set();
    for (const [bi, bj, t0] of list || []) {
      const theme = THEME_ALIAS[t0] || t0, key = `${this.world.continentOfBlock(bi)}:${theme}`;
      if (this.world.blockTheme(bi, bj) || !THEMES[theme] || used.has(key)) continue; // 합쳐진 테마가 겹치면 하나만
      used.add(key); this.generator.exploreBlock(this.world, bi, bj, theme);
    }
  }
}
