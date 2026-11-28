// 구역 개척: 다 사 둔 구역과 가로·세로로 맞닿은 빈 구역에 방향을 고르고, 테마를 골라 땅을 만든다.
// 만든 구역의 영토는 지금처럼 하나씩 해금한다. 숲은 가운데 고정.
import { THEMES } from '../core/config.js';

// 화면에서 본 방향 이름 (지도 (0,0)이 화면 위쪽 꼭짓점)
const DIRS = { '-1,-1': '위', '1,1': '아래', '1,-1': '오른쪽', '-1,1': '왼쪽', '0,-1': '오른쪽 위', '-1,0': '왼쪽 위', '1,0': '오른쪽 아래', '0,1': '왼쪽 아래' };

export class ExpansionService {
  constructor({ world, generator, events }) { Object.assign(this, { world, generator, events }); }

  options() { return this.world.expandableBlocks(); }
  canExplore(bi, bj) { return this.options().some(o => o.bi === bi && o.bj === bj); }
  themesLeft() { const used = this.world.usedThemes(); return Object.keys(THEMES).filter(k => !used.has(k)); }
  direction(bi, bj) { const c = Math.floor(this.world.blocksPerSide / 2); return DIRS[`${bi - c},${bj - c}`] || ''; }

  explore(bi, bj, theme) {
    if (!this.canExplore(bi, bj)) return { ok: false, reason: '맞닿은 구역의 땅을 모두 사야 이쪽으로 나아갈 수 있어요' };
    if (!THEMES[theme] || !this.themesLeft().includes(theme)) return { ok: false, reason: '이미 고른 테마예요' };
    const towns = this.generator.exploreBlock(this.world, bi, bj, theme);
    this.events.emit('block:explored', { bi, bj, theme, towns });
    return { ok: true, theme };
  }

  // 저장: 가운데(숲)를 뺀 개척 구역 [bi, bj, 테마]
  serialize() {
    const out = [], n = this.world.blocksPerSide, c = Math.floor(n / 2);
    for (let bj = 0; bj < n; bj++) for (let bi = 0; bi < n; bi++) {
      const t = this.world.blockTheme(bi, bj);
      if (t && !(bi === c && bj === c)) out.push([bi, bj, t]);
    }
    return out;
  }
  restore(list) {
    for (const [bi, bj, theme] of list || []) if (!this.world.blockTheme(bi, bj) && THEMES[theme]) this.generator.exploreBlock(this.world, bi, bj, theme);
  }
}
