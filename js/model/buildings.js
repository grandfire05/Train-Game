// 건물 계층. 열차가 들렀을 때의 동작(visit)과 시간 경과(update)를 종류별로 다형적으로 구현한다.
// 새 건물 종류는 Building을 상속하고 BuildingFactory에 등록하면 된다 (OCP, LSP).
import { RULES, CARGO, CITY_LEVELS, BUILDINGS, extentOf } from '../core/config.js';
import { MODS, buildCostOf, themeMod, discount, themeOfBuilding, themeOfCargo } from '../core/skills.js';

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
  get extent() { return extentOf(this.def, this.axis); }
  get center() { const [a, b] = this.extent; return [this.anchor.i + a / 2, this.anchor.j + b / 2]; }
  get isHub() { return !!this.def.hub; }
  get name() { return this.def.name; }
  get kind() { return this.def.kind; }
  get removable() { return true; }
  get upgradable() { return true; }
  get refund() { return buildCostOf(this.type); }

  // 기술 보정: 종류별로 rateBonus()를 다르게 준다
  rateBonus() { return 0; }
  get theme() { return themeOfBuilding(this.type); }
  rate(level = this.level) { return this.def.rate * (1 + RULES.upgradeRateBonus * level) * (1 + this.rateBonus()); }
  capacity(level = this.level) { return Math.round((RULES.stockBase + RULES.stockPerLevel * level) * (1 + MODS.stock + themeMod(this.theme, 'stock'))); }
  upgradeCost() { return Math.round(this.def.cost * RULES.upgradeCostFactor * Math.pow(RULES.upgradeCostGrowth, this.level) * (1 - discount('upgradeDiscount', this.theme))); }

  update(dt) {}
  visit(train, route, ctx) {}
  detach() { for (const t of this.tiles) if (t.building === this) t.building = null; }

  serialize() { return { type: this.type, i: this.anchor.i, j: this.anchor.j, level: this.level, axis: this.axis, facing: this.facing ?? null }; }
  restore(o) { this.level = o.level || 0; this.axis = o.axis || 'i'; this.facing = o.facing ?? null; }
}

export class Producer extends Building {
  constructor(type, tiles) { super(type, tiles); this.stock = 0; this.connected = false; }
  get output() { return this.def.output; }
  rateBonus() { return MODS.produceRate + themeMod(this.theme, 'produceRate'); }
  update(dt) { this.stock = Math.min(this.capacity(), this.stock + this.rate() * dt); }
  visit(train) {
    if (!train.carries(this.output)) return;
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
  rateBonus() { return MODS.craftRate + themeMod(this.theme, 'craftRate'); }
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

  // 재료는 그 재료를 실은 열차가 내려놓고, 완성품은 그 등급을 실을 수 있는 열차가 가져간다
  visit(train) {
    for (const k in this.inputs) {
      const n = Math.min(train.count(k), Math.floor(this.inputCapacity() - this.has(k)));
      if (n > 0) { this.inventory[k] = this.has(k) + n; train.remove(k, n); }
    }
    const m = train.carries(this.product) ? Math.min(Math.floor(this.output), train.free) : 0;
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
    this.saturation = {};
  }
  get name() { return this.profile.name; }
  get removable() { return false; }
  get upgradable() { return false; }
  get refund() { return 0; }

  demand(k) { const d = this.profile.demand[k] || 1; return d > 1 ? d + MODS.favorite : d; }
  favorites() { return Object.keys(this.profile.demand).filter(k => this.profile.demand[k] >= 2); }
  levelMultiplier() { return 1 + RULES.cityLevelPriceBonus * this.cityLevel; }
  saturationOf(k) { return this.saturation[k] ?? 1; }
  price(k) { return CARGO[k].price * this.demand(k) * this.saturationOf(k) * this.levelMultiplier() * (1 + MODS.sellPrice + themeMod(themeOfCargo(k), 'sellPrice') + themeMod(this.anchor.territory.type, 'townPrice')); }
  nextLevelXp() { return CITY_LEVELS[this.cityLevel] ?? null; }

  update(dt) {
    for (const k in this.saturation) this.saturation[k] = Math.min(1, this.saturation[k] + RULES.saturationRecoverPerSec * (1 + MODS.satRecover) * dt);
  }

  // 마을은 판매만: 열차가 실은 화물을 전부 판다 (보관·꺼내기는 저장소 몫)
  visit(train, route, ctx) {
    let income = 0;
    const sold = [];
    for (const [k, n] of train.entries()) {
      train.remove(k, n);
      income += Math.round(this.price(k) * n);
      this.saturation[k] = Math.max(RULES.saturationMin, this.saturationOf(k) - RULES.saturationPerUnit * (1 - MODS.satDrop) * n);
      sold.push(k);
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

  serialize() { return { ...super.serialize(), xp: this.xp, cityLevel: this.cityLevel, saturation: { ...this.saturation } }; }
  restore(o) { super.restore(o); this.xp = o.xp || 0; this.cityLevel = o.cityLevel || 0; this.saturation = o.saturation || {}; }
}

// 저장소: 2칸짜리 거점(허브). 전체 용량 안에서 화물을 보관한다.
// 열차가 들르면 노선 설정대로 화물별로 넣기 → 꺼내기(그 화물 등급을 실을 수 있는 열차만) 순서로 처리한다.
export class Depot extends Building {
  constructor(type, tiles) { super(type, tiles); this.stock = {}; }
  get key() { return `${this.anchor.i},${this.anchor.j}`; }
  capacity(level = this.level) { return Math.round((this.def.capacityBase + this.def.capacityPerLevel * level) * (1 + MODS.depotCap)); }
  get total() { let n = 0; for (const k in this.stock) n += this.stock[k]; return n; }
  get room() { return Math.max(0, this.capacity() - this.total); }
  stored(k) { return this.stock[k] || 0; }

  visit(train, route, ctx) {
    let stored = 0;
    for (const [k, n] of train.entries()) {
      if (route.depotMode(this, k) !== 'store') continue;
      const m = Math.min(n, this.room);
      if (m > 0) { train.remove(k, m); this.stock[k] = this.stored(k) + m; stored += m; }
    }
    for (const k of Object.keys(this.stock)) {
      if (route.depotMode(this, k) !== 'take' || !train.carries(k)) continue;
      const m = Math.min(this.stored(k), train.free);
      if (m > 0) { train.add(k, m); this.stock[k] -= m; if (!this.stock[k]) delete this.stock[k]; }
    }
    if (stored && ctx) ctx.events.emit('depot:stored', { depot: this, count: stored });
  }

  serialize() { return { ...super.serialize(), stock: { ...this.stock } }; }
  restore(o) { super.restore(o); this.stock = { ...(o.stock || {}) }; }
}

const BUILDING_CLASSES = { producer: Producer, processor: Processor, city: City, depot: Depot };

export class BuildingFactory {
  create(type, tiles, extra) {
    const Cls = BUILDING_CLASSES[BUILDINGS[type].kind];
    return new Cls(type, tiles, extra);
  }
}
