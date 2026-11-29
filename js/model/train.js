// 열차 = 위치(노선 위 진행도) + 화물칸 + 적재 화물 + 운행 설정. 움직임은 RouteSystem이 담당한다.
// v7.1 화물칸은 한 종류: 어떤 화물이든 같은 칸에 싣는다. 칸을 붙일수록 길어지고 많이 싣는다.
import { RULES, CARGO, WAGON } from '../core/config.js';
import { MODS } from '../core/skills.js';
import { StopOrders } from './orders.js';

export class Train {
  constructor(s = 0) { this.s = s; this.paid = []; this.cargo = {}; this.dwell = 0; this.handled = 0; this.orders = new StopOrders(); } // paid: 화물칸마다 낸 값 (빼면 마지막 것부터 환불)

  get wagons() { return this.paid.length; }
  get cars() { return this.wagons; }
  get speed() { return RULES.trainSpeed * (1 + MODS.trainSpeed); }
  get perWagon() { return WAGON.cap + MODS.wagonCap; }
  get capacity() { return this.wagons * this.perWagon; }
  get load() { let n = 0; for (const k in this.cargo) n += this.cargo[k]; return n; }
  freeFor() { return Math.max(0, this.capacity - this.load); }
  // 운행 경로에서 차지하는 길이 (기관차 + 화물칸)
  get length() { return (this.wagons + 1) * 0.5 + 0.5; }

  carries(k) { return !!CARGO[k] && this.wagons > 0; }
  count(k) { return this.cargo[k] || 0; }
  add(k, n) { if (n > 0) { this.cargo[k] = this.count(k) + n; this.handled += n; } }
  remove(k, n) { this.moved = (this.moved || 0) + n; this.handled += n; this.cargo[k] = this.count(k) - n; if (this.cargo[k] <= 0) delete this.cargo[k]; }
  entries() { return Object.entries(this.cargo); }
  // 칸을 뺐을 때 넘친 화물은 버린다
  trim() {
    let over = this.load - this.capacity;
    for (const k of Object.keys(this.cargo)) { if (over <= 0) break; const d = Math.min(over, this.cargo[k]); this.remove(k, d); over -= d; }
  }

  // 칸마다 실린 화물 하나 (그리기용): 실은 순서대로 칸을 채운다
  carCargo() {
    const per = this.perWagon, list = [];
    for (const [k, n] of this.entries()) for (let i = 0; i < n; i++) list.push(k);
    return this.paid.map((_, i) => list[i * per] || null);
  }

  serialize() { return { s: this.s, paid: [...this.paid], cargo: { ...this.cargo }, orders: this.orders.serialize() }; }
  static restore(o) {
    const t = new Train(o.s || 0);
    if (Array.isArray(o.paid)) t.paid = o.paid.slice(0, RULES.maxWagons + 10);
    else { const n = { raw: 4, processed: 3, product: 2 }[o.type] || 4; t.paid = Array(n).fill(RULES.wagonCost); }
    for (const [k, n] of Object.entries(o.cargo || {})) if (CARGO[k]) t.cargo[k] = n;
    if (o.orders) t.orders = new StopOrders(o.orders);
    t.trim();
    return t;
  }
}
