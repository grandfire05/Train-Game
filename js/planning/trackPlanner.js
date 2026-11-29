// 선로 그리기 초안. 기존 선로 위로 지나가며 잇거나(갈림길·교차로), 지나온 칸으로 돌아와 고리를 만들 수 있다.
// 확정 시 TrackService가 선로망에 반영한다.
import { RULES, RESOURCES, GROUNDS } from '../core/config.js';
import { dirBetween } from '../core/util.js';
import { opposite } from '../world/world.js';

export class TrackPlanner {
  constructor(world, network) { this.world = world; this.network = network; this.restrict = null; this.guide = null; this.reset(); }

  reset() { this.path = []; this.closed = false; this.ended = false; }
  get active() { return this.path.length > 0; }

  // 자원 칸(광석·목재)은 생산 건물 자리라 선로가 지나갈 수 없다
  canPass(t) { return !!t && t.owned && t.trackable && !t.resource && (!t.building || t.building.kind === 'processor') && (!this.restrict || this.restrict.has(t)); }
  // 선로를 깔 수 없는 이유 (깔 수 있으면 null). 마을은 출발·도착 지점이라 막힌 칸이 아님
  blockReason(t) {
    if (!t) return '지도 밖이에요';
    if (!t.owned) return '잠긴 영토예요';
    if (t.isHub) return null;
    if (t.resource) return `${RESOURCES[t.resource].name} 자원 칸 — 생산 건물 자리라 옆으로 지나가야 해요`;
    if (!t.trackable) { const p = GROUNDS[t.ground].pass; return p ? `${GROUNDS[t.ground].name} 위에는 연구 「${p.name}」을 하면 깔 수 있어요` : `${GROUNDS[t.ground].name} 위에는 깔 수 없어요`; }
    if (t.building && t.building.kind !== 'processor') return `${t.building.name} 칸은 지나갈 수 없어요`;
    if (this.restricted(t)) return '지금은 반짝이는 칸만 따라 그려 주세요';
    return null;
  }
  restricted(t) { return !!this.restrict && !this.restrict.has(t) && !t.isHub; }

  canStart(t) { return this.canPass(t) || (!!t && t.isHub && t.owned); }
  begin(t) {
    if (this.guide) return this.beginGuided(t);
    if (!this.canStart(t)) return false; this.path = [t]; this.closed = false; this.ended = false; return true;
  }

  // ── 튜토리얼 안내선 모드: 정해진 순서(guide)대로만 그려진다. 커서를 대충 따라가도 안내선에 맞춰 붙는다 ──
  // 마을(시작) 또는 이미 깔린 안내선 칸에서만 시작할 수 있다
  beginGuided(t) {
    const g = this.guide;
    let k = t && t.isHub ? 0 : g.indexOf(t);
    if (k < 0 || (k > 0 && !t.hasTrack)) return false;
    // 이미 이어 둔 구간 끝에서 이어 그리기: 연결된 마지막 칸으로 옮겨 시작
    while (k + 1 < g.length && this.linked(g[k], g[k + 1])) k++;
    if (k >= g.length - 1) return false;
    this.gi = this.g0 = k; this.path = [g[k]]; this.closed = false; this.ended = false;
    return true;
  }
  linked(a, b) {
    const d = dirBetween(a, b);
    return a.isHub ? b.hasLink(opposite(d)) : b.isHub ? a.hasLink(d) : a.hasLink(d) && b.hasLink(opposite(d));
  }
  extendGuided(target) {
    const g = this.guide;
    let ti = target.isHub ? (this.gi > g.length / 2 ? g.length - 1 : -1) : g.indexOf(target);
    if (ti < 0) return;
    if (ti > this.gi) {
      if (ti - this.gi > 3) return; // 너무 멀리 건너뛰면 무시 (커서를 안내선 따라 움직이게)
      for (let k = this.gi + 1; k <= ti; k++) this.path.push(g[k]);
      this.gi = ti;
    } else if (ti < this.gi && ti >= this.g0) {
      this.path.length = ti - this.g0 + 1; this.gi = ti;
    }
    this.ended = this.gi === g.length - 1;
  }

  stepToward(a, b) {
    const di = Math.sign(b.i - a.i), dj = Math.sign(b.j - a.j);
    if (!di && !dj) return null;
    return Math.abs(b.i - a.i) >= Math.abs(b.j - a.j) ? this.world.tileAt(a.i + di, a.j) : this.world.tileAt(a.i, a.j + dj);
  }

  extend(target) {
    if (!target || !this.active) return;
    if (this.guide) return this.extendGuided(target);
    const path = this.path, last = path[path.length - 1];
    if (target === last) return;
    if (path.length >= 2 && target === path[path.length - 2]) { path.pop(); this.closed = false; this.ended = false; return; }
    if (this.closed || this.ended) return;
    let cur = last;
    for (let guard = 0; guard < 40 && cur !== target; guard++) {
      const next = this.stepToward(cur, target);
      if (!next) return;
      if (next.isHub) { if (next.owned && !cur.isHub) { path.push(next); this.ended = true; } return; }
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
      if (a.isHub && b.isHub) continue;
      const id = [a.key, b.key].sort().join('|');
      if (seen.has(id)) continue;
      seen.add(id);
      const d = dirBetween(a, b);
      const exists = a.isHub ? b.hasLink(opposite(d)) : b.isHub ? a.hasLink(d) : a.hasLink(d) && b.hasLink(opposite(d));
      if (!exists) out.push([a, b]);
    }
    return out;
  }

  // 연결 비용 + 처음 선로가 놓이는 방해 지형 칸의 추가 비용 (철교·터널 …)
  cost() {
    const fresh = new Set();
    for (const [a, b] of this.newLinks()) for (const t of [a, b]) if (!t.isHub && !t.hasTrack && t.passCost) fresh.add(t);
    let extra = 0; for (const t of fresh) extra += t.passCost;
    return this.newLinks().length * RULES.trackCost + extra;
  }

  // 가공 시설 칸은 직선이 유지되어야 한다
  problem() {
    const masks = new Map();
    for (const [a, b] of this.newLinks()) {
      const d = dirBetween(a, b);
      if (!a.isHub) masks.set(a, (masks.get(a) ?? a.links) | (1 << d));
      if (!b.isHub) masks.set(b, (masks.get(b) ?? b.links) | (1 << opposite(d)));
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
