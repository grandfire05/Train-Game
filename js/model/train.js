// 열차 = 종류 + 위치(노선 위 진행도) + 적재 화물. 움직임은 RouteSystem이 담당한다.
// 종류(TRAIN_TYPES)가 실을 수 있는 화물 등급·칸 수·속도를 정한다.
import { TRAIN_TYPES, CARGO } from '../core/config.js';
import { MODS } from '../core/skills.js';

export class Train {
  constructor(type = 'raw', s = 0, paid = 0) {
    this.type = TRAIN_TYPES[type] ? type : 'raw';
    this.s = s; this.paid = paid; this.cargo = {};
  }

  get def() { return TRAIN_TYPES[this.type]; }
  get cars() { return this.def.cars + MODS.trainCars; }
  get speed() { return this.def.speed * (1 + MODS.trainSpeed); }
  get capacity() { return this.cars * this.def.carCapacity; }
  get load() { let n = 0; for (const k in this.cargo) n += this.cargo[k]; return n; }
  get free() { return this.capacity - this.load; }

  carries(k) { return this.def.tiers.includes(CARGO[k].tier); }
  count(k) { return this.cargo[k] || 0; }
  add(k, n) { if (n > 0) this.cargo[k] = this.count(k) + n; }
  remove(k, n) { this.cargo[k] = this.count(k) - n; if (this.cargo[k] <= 0) delete this.cargo[k]; }
  entries() { return Object.entries(this.cargo); }

  // 칸별로 어떤 화물을 싣고 있는지 (그리기용)
  carCargo() {
    const units = [];
    for (const [k, n] of this.entries()) for (let i = 0; i < n; i++) units.push(k);
    return Array.from({ length: this.cars }, (_, i) => units[i * this.def.carCapacity] || null);
  }

  serialize() { return { type: this.type, s: this.s, paid: this.paid, cargo: { ...this.cargo } }; }
  // 종류가 없거나 없어진 종류(옛 저장소 열차)는 원자재 열차로
  static restore(o) {
    const t = new Train(o.type || 'raw', o.s, o.paid);
    for (const [k, n] of Object.entries(o.cargo || {})) if (CARGO[k] && t.carries(k)) t.cargo[k] = n;
    return t;
  }
}
