// 노선 = 마을에 닿은 선로 묶음 하나 + 운행 경로(trip) + 열차와 화물 설정.
// 노선은 선로망이 바뀔 때마다 RouteSystem이 다시 계산한다.
import { RULES } from '../core/config.js';
import { mod } from '../core/util.js';

let nextRouteId = 1;

export class Route {
  constructor(spec) {
    this.id = nextRouteId++;
    this.spec = spec;
    this.hub = spec.hub;
    this.tiles = spec.tiles;          // Set<Tile>
    this.direction = 1;
    this.trains = [];
    this.modes = {};
    this.trip = null;
    this.createdAt = 0;
  }
  static syncNextId(ids) { nextRouteId = Math.max(nextRouteId, ...ids.map(i => i + 1)); }
  static takeId() { return nextRouteId++; }

  get connected() { return !!this.hub; }
  get trackLength() { return this.tiles.size; }
  get junctions() { return [...this.tiles].filter(t => t.isJunction).length; }
  get canFlip() { return this.junctions > 0 || this.hasCycle; }
  get hasCycle() { return !!(this.trip && this.trip.hasCycle); }

  // 순환선(거점에서 나가 되돌아오지 않고 한 방향으로 돌아오는 노선): 길이 3칸마다 1대
  // 왕복선(되돌아오는 구간이 있는 노선): 무조건 1대
  get isLoop() { return !!(this.trip && this.trip.oneWay); }
  get maxTrains() {
    if (!this.trip) return 0;
    return this.isLoop ? Math.max(1, Math.floor(this.trip.length / RULES.loopTilesPerTrain)) : 1;
  }
  trainsOf(type) { return this.trains.filter(t => t.type === type); }

  get kind() {
    if (!this.connected) return 'none';
    if (this.spec.otherHubs && this.spec.otherHubs.length) return 'multi';
    if (this.hasCycle) return 'ring';
    return this.junctions ? 'branch' : 'line';
  }
  get kindLabel() { return { none: '미연결', multi: '거점 연결', ring: '고리', branch: '갈래', line: '왕복' }[this.kind]; }

  setTrip(trip) {
    const counts = new Map();
    trip.tiles.forEach(t => { if (!t.isHub) counts.set(t, (counts.get(t) || 0) + 1); });
    trip.oneWay = [...counts.values()].every(c => c === 1) && !trip.segs.some((g, k) => g.half && !trip.tiles[k].isHub);
    this.trip = trip;
  }

  // 저장소별·화물별 처리 (기본: 넣기). modes = { '저장소키': { 화물: 'take'|'pass' } }
  depotMode(depot, k) { return (this.modes[depot.key] && this.modes[depot.key][k]) || 'store'; }
  setDepotMode(depot, k, m) {
    const row = { ...(this.modes[depot.key] || {}) };
    if (m === 'store') delete row[k]; else row[k] = m;
    this.modes = { ...this.modes, [depot.key]: row };
  }
  depots() { const out = new Set(); for (const t of this.trip ? this.trip.tiles : []) if (t.building && t.building.kind === 'depot') out.add(t.building); return [...out]; }

  lapTime(speed = 1) { return this.trip.segs.reduce((a, g) => a + g.len / g.speed, 0) / (RULES.trainSpeed * speed); }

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
    const pts = this.trip.tiles.filter(t => !t.isHub);
    let a = 0;
    for (let n = 0; n < pts.length; n++) { const p = pts[n], q = pts[(n + 1) % pts.length]; a += p.i * q.j - q.i * p.j; }
    return a > 0;
  }

  serialize() {
    return { id: this.id, tiles: [...this.tiles].map(t => [t.i, t.j]), direction: this.direction, modes: { ...this.modes },
      createdAt: this.createdAt, trains: this.trains.map(t => t.serialize()) };
  }
}
