// v7.1 운행 설정: 열차마다 정거장(건물)별로 할 일 하나 + (마을·저장소는) 다룰 화물.
// 값이 없으면 그 건물 종류의 기본 할 일(STOP_MODES 첫 값)과 모든 화물.
// 열차(Train)가 하나씩 갖고, 건물은 들른 열차의 설정을 보고 싣고 내린다 (SRP: 규칙 저장·해석만).
import { STOP_MODES } from '../core/config.js';

export class StopOrders {
  constructor(map = {}) { this.map = StopOrders.clean(map); }

  rule(b) {
    const opts = STOP_MODES[b.kind] || {}, def = Object.keys(opts)[0], v = this.map[b.key];
    if (!v) return { m: def, c: null };
    const m = typeof v === 'string' ? v : v.m;
    return { m: m in opts ? m : def, c: typeof v === 'object' && Array.isArray(v.c) && v.c.length ? v.c : null };
  }
  set(b, rule) {
    const def = Object.keys(STOP_MODES[b.kind] || {})[0], next = { ...this.map };
    const c = rule.c && rule.c.length ? [...rule.c] : null;
    if (rule.m === def && !c) delete next[b.key]; else next[b.key] = c ? { m: rule.m, c } : rule.m;
    this.map = next;
  }
  mode(b) { return this.rule(b).m; }
  allows(b, k) { const c = this.rule(b).c; return !c || c.includes(k); }
  skips(b) { const m = this.mode(b); return m === 'skip' || m === 'pass'; }
  get changed() { return Object.keys(this.map).length; }
  copy() { return new StopOrders(this.map); }
  serialize() { return { ...this.map }; }

  // 저장 데이터 정리: 문자열(할 일) 또는 { m, c:[화물] }만 남긴다
  static clean(m) {
    const out = {};
    for (const [k, v] of Object.entries(m || {})) {
      if (typeof v === 'string') out[k] = v;
      else if (v && typeof v.m === 'string') out[k] = Array.isArray(v.c) && v.c.length ? { m: v.m, c: v.c.filter(x => typeof x === 'string') } : v.m;
    }
    return out;
  }
}
