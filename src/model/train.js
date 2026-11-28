// 열차 = 위치(노선 위 진행도) + 적재 화물. 움직임은 RouteSystem이 담당한다.
import { RULES } from '../core/config.js';

export class Train {
  constructor(s = 0, paid = 0) { this.s = s; this.paid = paid; this.cargo = {}; }

  get capacity() { return RULES.cars * RULES.carCapacity; }
  get load() { let n = 0; for (const k in this.cargo) n += this.cargo[k]; return n; }
  get free() { return this.capacity - this.load; }

  count(k) { return this.cargo[k] || 0; }
  add(k, n) { if (n > 0) this.cargo[k] = this.count(k) + n; }
  remove(k, n) { this.cargo[k] = this.count(k) - n; if (this.cargo[k] <= 0) delete this.cargo[k]; }
  entries() { return Object.entries(this.cargo); }

  // 칸별로 어떤 화물을 싣고 있는지 (그리기용)
  carCargo() {
    const units = [];
    for (const [k, n] of this.entries()) for (let i = 0; i < n; i++) units.push(k);
    return Array.from({ length: RULES.cars }, (_, i) => units[i * RULES.carCapacity] || null);
  }

  serialize() { return { s: this.s, paid: this.paid, cargo: { ...this.cargo } }; }
  static restore(o) { const t = new Train(o.s, o.paid); t.cargo = { ...o.cargo }; return t; }
}
