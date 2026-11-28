// 건물 계층. 열차가 들렀을 때의 동작(visit)과 시간 경과(update)를 종류별로 다형적으로 구현한다.
// 새 건물 종류는 Building을 상속하고 BuildingFactory에 등록하면 된다 (OCP, LSP).
import { RULES, CARGO, CITY_LEVELS, BUILDINGS } from '../core/config.js';

export class Building {
  constructor(type, tiles) {
    this.type = type;
    this.def = BUILDINGS[type];
    this.tiles = tiles;
    this.level = 0;
    this.axis = 'i';
    for (const t of tiles) t.building = this;
  }
  get anchor() { return this.tiles[0]; }
  get name() { return this.def.name; }
  get kind() { return this.def.kind; }
  get removable() { return true; }
  get upgradable() { return true; }
  get refund() { return this.def.cost; }

  rate(level = this.level) { return this.def.rate * (1 + RULES.upgradeRateBonus * level); }
  capacity(level = this.level) { return RULES.stockBase + RULES.stockPerLevel * level; }
  upgradeCost() { return Math.round(this.def.cost * RULES.upgradeCostFactor * Math.pow(RULES.upgradeCostGrowth, this.level)); }

  update(dt) {}
  visit(train, route, ctx) {}
  detach() { for (const t of this.tiles) if (t.building === this) t.building = null; }

  serialize() { return { type: this.type, i: this.anchor.i, j: this.anchor.j, level: this.level, axis: this.axis, facing: this.facing ?? null }; }
  restore(o) { this.level = o.level || 0; this.axis = o.axis || 'i'; this.facing = o.facing ?? null; }
}

export class Producer extends Building {
  constructor(type, tiles) { super(type, tiles); this.stock = 0; this.connected = false; }
  get output() { return this.def.output; }
  update(dt) { this.stock = Math.min(this.capacity(), this.stock + this.rate() * dt); }
  visit(train) {
    const n = Math.min(Math.floor(this.stock), train.free);
    if (n > 0) { train.add(this.output, n); this.stock -= n; }
  }
  serialize() { return { ...super.serialize(), stock: this.stock }; }
  restore(o) { super.restore(o); this.stock = o.stock || 0; }
}

export class Processor extends Building {
  constructor(type, tiles) { super(type, tiles); this.inventory = {}; this.output = 0; this.progress = 0; }
  get inputs() { return this.def.inputs; }
  get product() { return this.def.output; }
  inputCapacity() { return this.capacity() * 2; }
  has(k) { return this.inventory[k] || 0; }
  canCraft() { return Object.entries(this.inputs).every(([k, n]) => this.has(k) >= n); }
  get working() { return this.canCraft() && this.output < this.capacity(); }
  inputFill() { return Math.min(...Object.keys(this.inputs).map(k => this.has(k) / this.inputCapacity())); }

  update(dt) {
    if (!this.working) return;
    this.progress += this.rate() * dt;
    while (this.progress >= 1 && this.working) {
      this.progress -= 1;
      for (const [k, n] of Object.entries(this.inputs)) this.inventory[k] -= n;
      this.output += 1;
    }
  }

  visit(train) {
    for (const k in this.inputs) {
      const n = Math.min(train.count(k), Math.floor(this.inputCapacity() - this.has(k)));
      if (n > 0) { this.inventory[k] = this.has(k) + n; train.remove(k, n); }
    }
    const m = Math.min(Math.floor(this.output), train.free);
    if (m > 0) { train.add(this.product, m); this.output -= m; }
  }

  serialize() { return { ...super.serialize(), inventory: { ...this.inventory }, output: this.output, progress: this.progress }; }
  restore(o) { super.restore(o); this.inventory = o.inventory || {}; this.output = o.output || 0; this.progress = o.progress || 0; }
}

export class City extends Building {
  constructor(type, tiles, profile) {
    super(type, tiles);
    this.profile = profile;
    this.xp = 0; this.cityLevel = 0;
    this.saturation = {}; this.warehouse = {};
  }
  get name() { return this.profile.name; }
  get removable() { return false; }
  get upgradable() { return false; }
  get refund() { return 0; }

  demand(k) { return this.profile.demand[k] || 1; }
  favorites() { return Object.keys(this.profile.demand).filter(k => this.profile.demand[k] >= 2); }
  levelMultiplier() { return 1 + RULES.cityLevelPriceBonus * this.cityLevel; }
  saturationOf(k) { return this.saturation[k] ?? 1; }
  price(k) { return CARGO[k].price * this.demand(k) * this.saturationOf(k) * this.levelMultiplier(); }
  nextLevelXp() { return CITY_LEVELS[this.cityLevel] ?? null; }
  stored(k) { return Math.floor(this.warehouse[k] || 0); }

  update(dt) {
    for (const k in this.saturation) this.saturation[k] = Math.min(1, this.saturation[k] + RULES.saturationRecoverPerSec * dt);
  }

  visit(train, route, ctx) {
    let income = 0;
    const sold = [];
    for (const [k, n] of train.entries()) {
      train.remove(k, n);
      if (route.modeOf(k) === 'sell') {
        income += Math.round(this.price(k) * n);
        this.saturation[k] = Math.max(RULES.saturationMin, this.saturationOf(k) - RULES.saturationPerUnit * n);
        sold.push(k);
      } else {
        this.warehouse[k] = (this.warehouse[k] || 0) + n;
      }
    }
    for (const k of route.takeList()) {
      const n = Math.min(this.stored(k), train.free);
      if (n > 0) { train.add(k, n); this.warehouse[k] -= n; }
    }
    if (income > 0) {
      this.xp += income;
      ctx.earn(income, this, route);
      for (const k of sold) ctx.events.emit('cargo:sold', { city: this, cargo: k });
      while (this.nextLevelXp() !== null && this.xp >= this.nextLevelXp()) {
        this.cityLevel++;
        ctx.events.emit('city:levelup', this);
      }
    }
  }

  serialize() { return { ...super.serialize(), xp: this.xp, cityLevel: this.cityLevel, saturation: { ...this.saturation }, warehouse: { ...this.warehouse } }; }
  restore(o) { super.restore(o); this.xp = o.xp || 0; this.cityLevel = o.cityLevel || 0; this.saturation = o.saturation || {}; this.warehouse = o.warehouse || {}; }
}

const BUILDING_CLASSES = { producer: Producer, processor: Processor, city: City };

export class BuildingFactory {
  create(type, tiles, extra) {
    const Cls = BUILDING_CLASSES[BUILDINGS[type].kind];
    return new Cls(type, tiles, extra);
  }
}
