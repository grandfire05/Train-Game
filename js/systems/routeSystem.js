// 노선 보관·재계산과 열차 이동.
// - 선로망이 바뀌면 노선을 다시 계산하고, 겹치는 칸이 가장 많은 옛 노선의 열차·설정을 넘겨받는다.
// - 교차로 칸에 다른 열차가 있으면 그 앞에서 기다린다.
// - 열차가 칸 중심을 지나면 그 칸 건물(가공 시설·마을)과, 직선 칸이면 양옆 생산 건물에 들른다.
import { MODS } from '../core/skills.js';
import { RULES } from '../core/config.js';
import { mod } from '../core/util.js';
import { pointOnSegment } from '../model/geometry.js';
import { Route } from '../model/route.js';
import { STATS } from '../core/stats.js';

// 열차 길이(칸): 기관차 + 화물칸마다 0.5칸
export const trainLength = train => (train.cars + 1) * 0.5;
const GAP_MARGIN = 0.4;

export class RouteSystem {
  constructor({ world, builder, registry, events, clock }) {
    Object.assign(this, { world, builder, registry, events, clock });
    this.routes = [];
    this.occupied = new Map(); // 교차로 칸 → 열차
  }

  get connectedRoutes() { return this.routes.filter(r => r.connected); }

  // 선로망 변경 후 호출. 반환: 자리를 잃어 회수된 열차들
  recompute(previous = this.routes) {
    for (const t of this.world.tileList) t.routes = [];
    const hubs = this.registry.hubs();
    const specs = this.builder.build(hubs);
    const next = specs.map(spec => new Route(spec));
    for (const r of next) {
      for (const t of r.tiles) t.routes.push(r);
      if (r.connected) r.setTrip(this.builder.trip(r.spec, 1));
    }
    const overflow = this.transfer(previous, next);
    this.routes = next;
    for (const r of next) for (const t of r.tiles) if (t.building && t.building.kind === 'processor' && t.straightAxis) t.building.axis = t.straightAxis;
    for (const b of this.registry.ofKind('producer')) {
      // 바로 옆 선로 (직선 선로를 먼저 바라본다)
      const ds = [0, 1, 2, 3].filter(k => { const n = this.world.neighbor(b.anchor, k); return n && n.hasTrack; });
      const d = ds.find(k => this.world.neighbor(b.anchor, k).straightAxis) ?? ds[0];
      b.connected = d !== undefined;
      if (b.connected) { b.facing = d; b.axis = d % 2 === 0 ? 'j' : 'i'; }
    }
    this.events.emit('routes:changed');
    return overflow;
  }

  // 옛 노선 → 새 노선으로 id·방향·화물 설정·열차 이전
  transfer(previous, next) {
    const overlap = (a, b) => { let n = 0; for (const t of a.tiles) if (b.tiles.has(t)) n++; return n; };
    const claimed = new Set();
    for (const r of next) {
      if (!r.connected) continue;
      let best = null, score = 0;
      for (const o of previous) { const s = overlap(o, r); if (s > score) { best = o; score = s; } }
      if (best && !claimed.has(best.id)) {
        claimed.add(best.id);
        Object.assign(r, { id: best.id, createdAt: best.createdAt });
        if (best.direction !== 1) { r.direction = best.direction; r.setTrip(this.builder.trip(r.spec, r.direction)); }
      } else { r.id = Route.takeId(); r.createdAt = this.clock.now; }
    }
    const overflow = [];
    for (const o of previous) {
      if (!o.trains.length) continue;
      let best = null, score = 0;
      for (const r of next) { if (!r.connected) continue; const s = overlap(o, r); if (s > score) { best = r; score = s; } }
      for (const t of o.trains) {
        if (best && best.trains.length < best.maxTrains) best.trains.push(t); else overflow.push(t);
      }
    }
    for (const r of next) this.spread(r);
    return overflow;
  }

  spread(r) { const k = r.trains.length; r.trains.forEach((t, i) => { t.s = i * r.trip.length / Math.max(1, k); }); }

  flip(route) {
    if (!route.trip) return false;
    route.direction *= -1;
    route.setTrip(this.builder.trip(route.spec, route.direction));
    this.spread(route);
    this.events.emit('routes:changed');
    return true;
  }

  routeById(id) { return this.connectedRoutes.find(r => r.id === id) || null; }
  trainCount() { return this.routes.reduce((a, r) => a + r.trains.length, 0); }

  pointAt(route, s) {
    const n = route.trip.length, v = mod(s, n), k = Math.floor(v);
    return pointOnSegment(route.trip.segs[k], v - k);
  }

  tileAtS(route, s) { return route.trip.tiles[Math.floor(mod(s, route.trip.length))]; }

  // 교차로 점유 현황
  computeOccupancy() {
    this.occupied.clear();
    for (const r of this.connectedRoutes) for (const train of r.trains) {
      for (let back = 0; back <= trainLength(train); back += 0.25) {
        const t = this.tileAtS(r, train.s - back);
        if (t.isCrossing && !this.occupied.has(t)) this.occupied.set(t, train);
      }
    }
  }

  update(dt, ctx) {
    this.computeOccupancy();
    for (const r of this.connectedRoutes) this.moveTrains(r, dt, ctx);
  }

  moveTrains(route, dt, ctx) {
    const n = route.trip.length;
    for (const train of route.trains) {
      if (train.dwell > 0) { train.dwell -= dt; train.waiting = true; train.stopped = true; continue; } // v6.3 정차해서 싣고 내리는 중
      train.stopped = false;
      const seg = route.segmentAt(train.s);
      let step = RULES.trainSpeed * train.speed * seg.speed / seg.len * dt;
      // 앞 열차의 꼬리까지 간격 유지 (종류마다 속도가 달라 빠른 열차는 뒤따라 감)
      for (const other of route.trains) {
        if (other === train) continue;
        const d = mod(other.s - train.s, n);
        step = Math.max(0, Math.min(step, d - trainLength(other) - GAP_MARGIN));
      }
      // 교차로 대기
      const boundary = Math.floor(train.s) + 1;
      if (train.s + step >= boundary) {
        const ahead = this.tileAtS(route, boundary);
        const holder = ahead.isCrossing ? this.occupied.get(ahead) : null;
        if (holder && holder !== train) step = Math.max(0, boundary - 0.001 - train.s);
      }
      train.waiting = step <= 1e-6;
      const before = train.s;
      train.s += step;
      if (Math.floor(before - 0.5) !== Math.floor(train.s - 0.5)) this.arrive(route, mod(Math.floor(train.s - 0.5), n), train, ctx);
      if (train.s >= n) train.s -= n;
      if (!train.waiting) {
        const head = this.tileAtS(route, train.s);
        if (head.isCrossing && !this.occupied.has(head)) this.occupied.set(head, train);
      }
    }
  }

  arrive(route, k, train, ctx) {
    const tile = route.trip.tiles[k], seg = route.trip.segs[k], m0 = train.moved || 0, h0 = train.handled || 0;
    if (tile.building) tile.building.visit(train, route, ctx);
    if (!seg.half) for (const n of this.world.sideNeighbors(tile)) if (n.building && n.building.kind === 'producer') n.building.visit(train, route, ctx);
    STATS.add('moved', route.id, (train.moved || 0) - m0); // 노선 운반량 = 내려놓은 화물 수
    const h = (train.handled || 0) - h0;
    // v7.6 컨테이너: 터미널에서는 개수와 상관없이 기본 정차만, 연구 「컨테이너화」는 개수당 시간을 줄임
    const fast = tile.building && tile.building.def.terminal;
    if (h > 0) train.dwell = (train.dwell || 0) + RULES.stopBase + (fast ? 0 : h * RULES.stopPerUnit * (1 - Math.min(0.9, MODS.dwellCut)));
  }
}
