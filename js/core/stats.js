// 생산 통계 (v6.1): 최근 1분(게임 시간) 동안 화물별 생산·사용·판매와 노선별 운반량.
// 5초짜리 칸 12개를 돌려 쓰는 고리 버퍼. 건물·노선이 add()로 바로 기록한다 (이벤트를 거치지 않아 가볍다).
const STAT_BUCKET = 5, STAT_SLOTS = 12, STAT_KINDS = ['made', 'used', 'sold', 'moved', 'shipped'];
const emptySlots = () => Array.from({ length: STAT_SLOTS }, () => ({}));

// v6.9 DIP: 통계도 한 판의 상태. createGame이 만들어 bindStats로 묶는다
export class ProductionStats {
  constructor() { this.reset(); }
  reset() { this.idx = 0; this.t = 0; this.elapsed = 0; for (const k of STAT_KINDS) this[k] = emptySlots(); }
  add(kind, key, n) { if (!(n > 0)) return; const o = this[kind][this.idx]; o[key] = (o[key] || 0) + n; }
  tick(dt) {
    this.t += dt; this.elapsed += dt;
    while (this.t >= STAT_BUCKET) {
      this.t -= STAT_BUCKET; this.idx = (this.idx + 1) % STAT_SLOTS;
      for (const k of STAT_KINDS) this[k][this.idx] = {};
    }
  }
  span() { return Math.max(1, Math.min(this.elapsed, (STAT_SLOTS - 1) * STAT_BUCKET + this.t)); }
  perMin(kind, key) { let s = 0; for (const o of this[kind]) s += o[key] || 0; return s * 60 / this.span(); }
  keys(...kinds) { const set = new Set(); for (const k of kinds) for (const o of this[k]) for (const x in o) set.add(x); return [...set]; }
}
export let STATS = new ProductionStats();
export function bindStats(s) { STATS = s; }
