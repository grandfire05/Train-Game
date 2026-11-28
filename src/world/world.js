// 지형 데이터 모델: 타일·영토·월드. 그리기나 규칙 판단은 하지 않는다 (SRP).
import { D4, tileKey } from '../core/util.js';
import { TERRAINS } from '../core/config.js';

export const opposite = d => (d + 2) % 4;
const BIT = d => 1 << d;

export class Tile {
  constructor(i, j, territory) {
    this.i = i; this.j = j; this.territory = territory;
    this.ground = 'land';      // land | water | rock | dense
    this.resource = null;      // ore | wood | null
    this.building = null;      // Building 점유
    this.links = 0;            // 선로 연결 방향 비트마스크 (D4 인덱스)
    this.routes = [];          // 이 칸을 지나는 노선 (교차로는 2개일 수 있음)
  }
  get key() { return tileKey(this.i, this.j); }
  get owned() { return this.territory.owned; }
  get isLand() { return this.ground === 'land'; }
  get isCity() { return !!(this.building && this.building.kind === 'city'); }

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
  get name() { return TERRAINS[this.type].name; }
  get color() { return TERRAINS[this.type].color; }
}

export class World {
  constructor(territoriesPerSide, territorySize) {
    this.territoriesPerSide = territoriesPerSide;
    this.territorySize = territorySize;
    this.size = territoriesPerSide * territorySize;
    this.tiles = new Map();
    this.tileList = [];
    this.territories = [];
  }

  addTerritory(t) { this.territories.push(t); }
  addTile(tile) { this.tiles.set(tile.key, tile); this.tileList.push(tile); tile.territory.tiles.push(tile); }
  tileAt(i, j) { return this.tiles.get(tileKey(i, j)) || null; }
  neighbor(t, d) { return this.tileAt(t.i + D4[d][0], t.j + D4[d][1]); }
  neighbors(t) { return [0, 1, 2, 3].map(d => this.neighbor(t, d)).filter(Boolean); }
  territoryLocal(T, li, lj) { return this.tileAt(T.ti * this.territorySize + li, T.tj * this.territorySize + lj); }
  ownedCount() { return this.territories.filter(t => t.owned).length; }
  isAdjacentToOwned(T) {
    return !T.owned && this.territories.some(o => o.owned && Math.abs(o.ti - T.ti) + Math.abs(o.tj - T.tj) === 1);
  }
  // 직선 선로 칸의 양옆 칸 (생산 건물 적재용)
  sideNeighbors(track) {
    const axis = track.straightAxis;
    if (!axis) return [];
    return (axis === 'i' ? [1, 3] : [0, 2]).map(d => this.neighbor(track, d)).filter(Boolean);
  }
  // 선로가 옆을 직선으로 지나가는 칸들 (생산 건물 적재용)
  besideStraightTracks(tile) {
    return [0, 1, 2, 3].map(d => ({ d, n: this.neighbor(tile, d) }))
      .filter(({ d, n }) => n && n.straightAxis && n.straightAxis !== (d % 2 === 0 ? 'i' : 'j'));
  }
}
