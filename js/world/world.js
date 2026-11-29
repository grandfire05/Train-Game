// 지형 데이터 모델: 타일·영토·월드. 그리기나 규칙 판단은 하지 않는다 (SRP).
import { D4, tileKey } from '../core/util.js';
import { THEMES, GROUNDS } from '../core/config.js';
import { UNLOCKED } from '../core/skills.js';

export const opposite = d => (d + 2) % 4;
const BIT = d => 1 << d;

export class Tile {
  constructor(i, j, territory) {
    this.i = i; this.j = j; this.territory = territory;
    this.ground = 'land';      // GROUNDS 키: land | water | rock | dense | lava | dune | tar
    this.resource = null;      // RESOURCES 키 또는 null
    this.surface = 0;          // 땅 색 변형 (0: 기본, 1: 해변 모래, 2: 밭)
    this.building = null;      // Building 점유
    this.links = 0;            // 선로 연결 방향 비트마스크 (D4 인덱스)
    this.routes = [];          // 이 칸을 지나는 노선 (교차로는 2개일 수 있음)
  }
  get key() { return tileKey(this.i, this.j); }
  get owned() { return this.territory.owned; }
  get isLand() { return this.ground === 'land'; }
  // 선로를 깔 수 있는 땅: 평지, 또는 연구로 통과를 해금한 방해 지형 (철교·터널 …)
  get trackable() { return this.isLand || UNLOCKED.has(`pass:${this.ground}`); }
  // 방해 지형 위 선로의 추가 비용 (평지는 0)
  get passCost() { const p = !this.isLand && GROUNDS[this.ground] && GROUNDS[this.ground].pass; return p ? p.cost : 0; }
  get isHub() { return !!(this.building && this.building.def.hub); }
  get isTown() { return !!(this.building && this.building.kind === 'city'); }

  // 선로 모양
  get hasTrack() { return this.links !== 0; }
  hasLink(d) { return (this.links & BIT(d)) !== 0; }
  dirs() { return [0, 1, 2, 3].filter(d => this.hasLink(d)); }
  get linkCount() { return this.dirs().length; }
  get isCrossing() { return this.links === 15; }
  get isJunction() { return this.linkCount === 3; }
  get straightAxis() { return this.links === 5 ? 'i' : this.links === 10 ? 'j' : null; }
  get route() { return this.routes[0] || null; }
}

export class Territory {
  constructor(index, ti, tj, type) {
    this.index = index; this.ti = ti; this.tj = tj; this.type = type;
    this.owned = false; this.tiles = [];
  }
  // type = 테마 키 (THEMES). 아직 개척 방향을 고르지 않은 구역은 null
  get explored() { return !!this.type; }
  get theme() { return THEMES[this.type] || null; }
  get name() { return this.theme ? this.theme.name : '미개척지'; }
  get color() { return this.theme ? this.theme.land[0] : '#8A9A8E'; }
}

export class World {
  constructor(territoriesPerSide, territorySize) {
    this.territoriesPerSide = territoriesPerSide;
    this.territorySize = territorySize;
    this.stride = territoriesPerSide; this.continents = 1;
    this.size = territoriesPerSide * territorySize;
    this.tiles = new Map();
    this.tileList = [];
    this.territories = [];
  }

  addTerritory(t) { this.territories.push(t); }
  addTile(tile) { this.tiles.set(tile.key, tile); this.tileList.push(tile); tile.territory.tiles.push(tile); }
  tileAt(i, j) { return this.tiles.get(tileKey(i, j)) || null; }
  // anchor에서 i로 a칸, j로 b칸인 직사각형 칸들 (밖으로 나가면 null 포함)
  area(anchor, a, b) { const out = []; for (let di = 0; di < a; di++) for (let dj = 0; dj < b; dj++) out.push(this.tileAt(anchor.i + di, anchor.j + dj)); return out; }
  neighbor(t, d) { return this.tileAt(t.i + D4[d][0], t.j + D4[d][1]); }
  // 바깥 선로가 이 칸들 쪽으로 이어져 있는가 (거점 연결 여부)
  linkedInto(tiles) {
    return tiles.some(t => [0, 1, 2, 3].some(d => { const n = this.neighbor(t, d); return n && !tiles.includes(n) && n.hasLink(opposite(d)); }));
  }
    neighbors(t) { return [0, 1, 2, 3].map(d => this.neighbor(t, d)).filter(Boolean); }
  territoryLocal(T, li, lj) { return this.tileAt(T.ti * this.territorySize + li, T.tj * this.territorySize + lj); }
  ownedThemes() { return new Set(this.territories.filter(t => t.owned).map(t => t.type)).size; }
  ownedCount() { return this.territories.filter(t => t.owned).length; }
  isAdjacentToOwned(T) {
    return T.explored && !T.owned && this.territories.some(o => o.owned && Math.abs(o.ti - T.ti) + Math.abs(o.tj - T.tj) === 1);
  }

  // ── 구역(영토 3×3 묶음) ──
  get blocksPerSide() { return Math.floor(this.territoriesPerSide / 3); }
  // v6.4 대륙: n번째 대륙은 영토 ti가 (n-1) × STRIDE 에서 시작. 구역 bi도 4칸씩 (3칸 땅 + 1칸 바다)
  get continentCount() { return this.continents || 1; }
  continentOfBlock(bi) { return Math.floor(bi / (this.stride / 3)) + 1; }
  continentOf(T) { return Math.floor(T.ti / this.stride) + 1; }
  continentBlocks(n) { const b0 = (n - 1) * (this.stride / 3), out = []; for (let bj = 0; bj < 3; bj++) for (let bi = b0; bi < b0 + 3; bi++) out.push([bi, bj]); return out; }
  continentCenter(n) { const S = this.territorySize; return [((n - 1) * this.stride + 4.5) * S, 4.5 * S]; }
  blockOf(T) { return [Math.floor(T.ti / 3), Math.floor(T.tj / 3)]; }
  blockTerritories(bi, bj) { return this.territories.filter(T => Math.floor(T.ti / 3) === bi && Math.floor(T.tj / 3) === bj); }
  blockTheme(bi, bj) { const ts = this.blockTerritories(bi, bj); return ts.length ? ts[0].type : null; }
  blockOwned(bi, bj) { const ts = this.blockTerritories(bi, bj); return ts.length > 0 && ts[0].explored && ts.every(T => T.owned); }
  usedThemes(n = 0) { return new Set(this.territories.filter(T => T.explored && (!n || this.continentOf(T) === n)).map(T => T.type)); }
  // 새로 개척할 수 있는 구역: 아직 비어 있고, 가로·세로로 맞닿은 구역 하나를 전부 사 둔 곳
  expandableBlocks() {
    const out = [];
    for (let c = 1; c <= this.continentCount; c++) {
      const blocks = this.continentBlocks(c), inC = (x, y) => blocks.some(([a, b]) => a === x && b === y);
      for (const [bi, bj] of blocks) {
        if (this.blockTheme(bi, bj)) continue;
        const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => inC(bi + a, bj + b) && this.blockOwned(bi + a, bj + b));
        if (near) out.push({ bi, bj, continent: c });
      }
    }
    return out;
  }
  // 선로 칸에 맞닿은 칸들 (생산 건물 적재용). 직선이든 커브·갈림길이든 상관없이 바로 옆이면 실어 간다
  sideNeighbors(track) {
    if (!track.hasTrack) return [];
    return this.neighbors(track).filter(n => !n.hasTrack);
  }
  // 선로가 옆을 직선으로 지나가는 칸들 (생산 건물 적재용)
  besideStraightTracks(tile) {
    return [0, 1, 2, 3].map(d => ({ d, n: this.neighbor(tile, d) }))
      .filter(({ d, n }) => n && n.straightAxis && n.straightAxis !== (d % 2 === 0 ? 'i' : 'j'));
  }
}
