// 최근 수익 기록 → 분당 수익 계산 (전체 / 노선별).
import { RULES } from '../core/config.js';

export class IncomeTracker {
  constructor(clock) { this.clock = clock; this.log = []; }

  record(amount, route) { this.log.push({ t: this.clock.now, amount, routeId: route ? route.id : null }); }

  trim() {
    const limit = this.clock.now - RULES.incomeWindowSec;
    while (this.log.length && this.log[0].t < limit) this.log.shift();
  }

  perMinute(routeId = null, since = 0) {
    const span = Math.max(1, Math.min(RULES.incomeWindowSec, this.clock.now - since));
    const sum = this.log.reduce((a, e) => a + (routeId === null || e.routeId === routeId ? e.amount : 0), 0);
    return sum * 60 / span;
  }
}
