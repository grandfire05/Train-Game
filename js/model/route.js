// 노선 = 마을에 닿은 선로 묶음 하나 + 운행 경로(trip) + 열차와 화물 설정.
// 노선은 선로망이 바뀔 때마다 RouteSystem이 다시 계산한다.
import { RULES } from '../core/config.js';
import { mod } from '../core/util.js';

let nextRouteId = 1;

export class Route {
  constructor(spec) {
    this.id = nextRouteId++;
    this.spec = spec;
    this.city = spec.city;
    this.tiles = spec.tiles;          // Set<Tile>
    this.direction = 1;
    this.trains = [];
    this.modes = {};
    this.trip = null;
    this.createdAt = 0;
  }
  static syncNextId(ids) { nextRouteId = Math.max(nextRouteId, ...ids.map(i => i + 1)); }
  static takeId() { return nextRouteId++; }

  get connected() { return !!this.city; }
  get trackLength() { return this.tiles.size; }
  get junctions() { return [...this.tiles].filter(t => t.isJunction).length; }
  get canFlip() { return this.junctions > 0 || this.hasCycle; }
  get hasCycle() { return !!(this.trip && this.trip.hasCycle); }

  // 되돌아가는 구간이 없는(마을에서 나가 한 방향으로만 돌아오는) 노선만 여러 대 운행
  get maxTrains() {
    if (!this.trip) return 0;
    return this.trip.oneWay ? Math.max(1, Math.floor(this.trip.length / 2)) : 1;
  }

  get kind() {
    if (!this.connected) return 'none';
    if (this.spec.otherCities && this.spec.otherCities.length) return 'multi';
    if (this.hasCycle) return 'ring';
    return this.junctions ? 'branch' : 'line';
  }
  get kindLabel() { return { none: '미연결', multi: '마을 연결', ring: '고리', branch: '갈래', line: '왕복' }[this.kind]; }

  setTrip(trip) {
    const counts = new Map();
    trip.tiles.forEach(t => { if (!t.isCity) counts.set(t, (counts.get(t) || 0) + 1); });
    trip.oneWay = [...counts.values()].every(c => c === 1) && !trip.segs.some((g, k) => g.half && !trip.tiles[k].isCity);
    this.trip = trip;
  }

  modeOf(k) { return this.modes[k] || 'sell'; }
  setMode(k, m) { if (m === 'sell') delete this.modes[k]; else this.modes[k] = m; }
  takeList() { return Object.keys(this.modes).filter(k => this.modes[k] === 'take'); }

  lapTime() { return this.trip.segs.reduce((a, g) => a + g.len / g.speed, 0) / RULES.trainSpeed; }

  stops(world) {
    const out = []; let last = null;
    const push = b => { if (b && b !== last) { out.push(b); last = b; } };
    this.trip.segs.forEach((g, k) => {
      const t = this.trip.tiles[k];
      if (t.building) push(t.building);
      if (!g.half) for (const n of world.sideNeighbors(t)) if (n.building && n.building.kind === 'producer') push(n.building);
    });
    return out;
  }

  segmentAt(s) { return this.trip.segs[Math.floor(mod(s, this.trip.length))]; }

  isClockwise() {
    const pts = this.trip.tiles.filter(t => !t.isCity);
    let a = 0;
    for (let n = 0; n < pts.length; n++) { const p = pts[n], q = pts[(n + 1) % pts.length]; a += p.i * q.j - q.i * p.j; }
    return a > 0;
  }

  serialize() {
    return { id: this.id, tiles: [...this.tiles].map(t => [t.i, t.j]), direction: this.direction, modes: { ...this.modes },
      createdAt: this.createdAt, trains: this.trains.map(t => t.serialize()) };
  }
}
