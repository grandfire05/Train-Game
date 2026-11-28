// 선로 그리기 초안. 기존 선로 위로 지나가며 잇거나(갈림길·교차로), 지나온 칸으로 돌아와 고리를 만들 수 있다.
// 확정 시 TrackService가 선로망에 반영한다.
import { RULES } from '../core/config.js';
import { dirBetween } from '../core/util.js';
import { opposite } from '../world/world.js';

export class TrackPlanner {
  constructor(world, network) { this.world = world; this.network = network; this.restrict = null; this.reset(); }

  reset() { this.path = []; this.closed = false; this.ended = false; }
  get active() { return this.path.length > 0; }

  // 자원 칸(광석·목재)은 생산 건물 자리라 선로가 지나갈 수 없다
  canPass(t) { return !!t && t.owned && t.isLand && !t.resource && (!t.building || t.building.kind === 'processor') && (!this.restrict || this.restrict.has(t)); }
  // 선로를 깔 수 없는 이유 (깔 수 있으면 null). 마을은 출발·도착 지점이라 막힌 칸이 아님
  blockReason(t) {
    if (!t) return '지도 밖이에요';
    if (!t.owned) return '잠긴 영토예요';
    if (t.isCity) return null;
    if (t.resource) return `${t.resource === 'ore' ? '광석' : '목재'} 자원 칸 — 생산 건물 자리라 옆으로 지나가야 해요`;
    if (t.ground === 'water') return '물 위에는 깔 수 없어요';
    if (t.ground === 'rock') return '바위산은 지나갈 수 없어요';
    if (t.ground === 'dense') return '울창한 숲은 지나갈 수 없어요';
    if (t.building && t.building.kind !== 'processor') return `${t.building.name} 칸은 지나갈 수 없어요`;
    if (this.restricted(t)) return '지금은 반짝이는 칸만 따라 그려 주세요';
    return null;
  }
  restricted(t) { return !!this.restrict && !this.restrict.has(t) && !t.isCity; }

  canStart(t) { return this.canPass(t) || (!!t && t.isCity && t.owned); }
  begin(t) { if (!this.canStart(t)) return false; this.path = [t]; this.closed = false; this.ended = false; return true; }

  stepToward(a, b) {
    const di = Math.sign(b.i - a.i), dj = Math.sign(b.j - a.j);
    if (!di && !dj) return null;
    return Math.abs(b.i - a.i) >= Math.abs(b.j - a.j) ? this.world.tileAt(a.i + di, a.j) : this.world.tileAt(a.i, a.j + dj);
  }

  extend(target) {
    if (!target || !this.active) return;
    const path = this.path, last = path[path.length - 1];
    if (target === last) return;
    if (path.length >= 2 && target === path[path.length - 2]) { path.pop(); this.closed = false; this.ended = false; return; }
    if (this.closed || this.ended) return;
    let cur = last;
    for (let guard = 0; guard < 40 && cur !== target; guard++) {
      const next = this.stepToward(cur, target);
      if (!next) return;
      if (next.isCity) { if (next.owned && !cur.isCity) { path.push(next); this.ended = true; } return; }
      const k = path.indexOf(next);
      if (k >= 0) { if (path.length - k >= 4) { path.push(next); this.closed = true; } return; }
      if (!this.canPass(next)) return;
      path.push(next); cur = next;
    }
  }

  // 새로 생길 연결 (이미 있는 연결 제외)
  newLinks() {
    const out = [], seen = new Set();
    for (let k = 0; k + 1 < this.path.length; k++) {
      const a = this.path[k], b = this.path[k + 1];
      if (a.isCity && b.isCity) continue;
      const id = [a.key, b.key].sort().join('|');
      if (seen.has(id)) continue;
      seen.add(id);
      const d = dirBetween(a, b);
      const exists = a.isCity ? b.hasLink(opposite(d)) : b.isCity ? a.hasLink(d) : a.hasLink(d) && b.hasLink(opposite(d));
      if (!exists) out.push([a, b]);
    }
    return out;
  }

  cost() { return this.newLinks().length * RULES.trackCost; }

  // 가공 시설 칸은 직선이 유지되어야 한다
  problem() {
    const masks = new Map();
    for (const [a, b] of this.newLinks()) {
      const d = dirBetween(a, b);
      if (!a.isCity) masks.set(a, (masks.get(a) ?? a.links) | (1 << d));
      if (!b.isCity) masks.set(b, (masks.get(b) ?? b.links) | (1 << opposite(d)));
    }
    for (const [t, m] of masks) if (!this.network.acceptsMask(t, m)) return `${t.building ? t.building.name + ' 칸은 직선으로만 지나갈 수 있어요' : '여기엔 선로를 깔 수 없어요'}`;
    return null;
  }

  // 결과: { ok, path, cost } | { ok:false, reason }
  finalize() {
    const path = this.path;
    const reason = path.length >= 2 ? this.problem() : null;
    const cost = path.length >= 2 ? this.cost() : 0;
    this.reset();
    if (path.length < 2) return { ok: false, reason: null };
    if (reason) return { ok: false, reason };
    if (!cost) return { ok: false, reason: '이미 깔린 선로예요' };
    return { ok: true, path, cost };
  }
}
