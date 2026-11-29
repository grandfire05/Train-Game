// 건물 계층. 열차가 들렀을 때의 동작(visit)과 시간 경과(update)를 종류별로 다형적으로 구현한다.
// 새 건물 종류는 Building을 상속하고 BuildingFactory에 등록하면 된다 (OCP, LSP).
import { RULES, CARGO, BUILDINGS, MAP, FACILITY_MAX, extentOf } from '../core/config.js';
import { projectSpec } from '../core/projects.js';
import { STATS } from '../core/stats.js';
import { MODS, buildCostOf, discount, themeOfBuilding } from '../core/skills.js';

export class Building {
  constructor(type, tiles) {
    this.type = type;
    this.def = BUILDINGS[type];
    this.tiles = tiles;
    this.level = 0;
    this.axis = 'i';
    this.resetAudit();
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
  get refund() { return this.paid || buildCostOf(this.type); } // v7.8 낸 값 그대로 돌려받음

  // 기술 보정: 종류별로 rateBonus()를 다르게 준다
  rateBonus() { return 0; }
  get theme() { return themeOfBuilding(this.type); }
  rate(level = this.level) { return this.def.rate * (1 + RULES.upgradeRateBonus * level) * (1 + this.rateBonus()); }
  capacity(level = this.level) { return Math.round((RULES.stockBase + RULES.stockPerLevel * level) * (1 + MODS.stock)); }
  upgradeCost() { return Math.round(this.def.cost * RULES.upgradeCostFactor * Math.pow(RULES.upgradeCostGrowth, this.level) * (1 - discount('upgradeDiscount', this.theme))); }

  // 공장 점검 (v5.0 실시간): 최근 약 90초 동안 얼마나 쉬었는지 (재료 부족 starved / 가득 참 full). 오래된 기록은 서서히 잊는다
  resetAudit() { this.audit = { t: 0, starved: 0, full: 0, lack: {} }; }
  tickAudit(dt) { const a = this.audit, k = Math.exp(-dt / 90); a.t = a.t * k + dt; a.starved *= k; a.full *= k; for (const x in a.lack) a.lack[x] *= k; return a; }
  update(dt) {}
  get key() { return `${this.anchor.i},${this.anchor.j}`; }
  visit(train, route, ctx) {}
  detach() { for (const t of this.tiles) if (t.building === this) t.building = null; }

  serialize() { return { type: this.type, i: this.anchor.i, j: this.anchor.j, level: this.level, axis: this.axis, facing: this.facing ?? null, paid: this.paid || 0 }; }
  restore(o) { this.level = o.level || 0; this.axis = o.axis || 'i'; this.facing = o.facing ?? null; this.paid = o.paid || 0; }
}

export class Producer extends Building {
  constructor(type, tiles) { super(type, tiles); this.stock = 0; this.connected = false; }
  get output() { return this.def.output; }
  rateBonus() { return MODS.produceRate; }
  update(dt) {
    this.tickAudit(dt);
    if (this.stock >= this.capacity() - 1e-6) this.audit.full += dt;
    const before = this.stock;
    this.stock = Math.min(this.capacity(), this.stock + this.rate() * dt);
    STATS.add('made', this.output, this.stock - before);
  }
  visit(train, route) {
    if (train.orders.mode(this) === 'skip') return;
    if (!train.carries(this.output)) return;
    const n = Math.min(Math.floor(this.stock), train.freeFor(this.output));
    if (n > 0) { train.add(this.output, n); this.stock -= n; }
  }
  serialize() { return { ...super.serialize(), stock: this.stock }; }
  restore(o) { super.restore(o); this.stock = o.stock || 0; }
}

export class Processor extends Building {
  constructor(type, tiles) { super(type, tiles); this.inventory = {}; this.output = 0; this.progress = 0; this.extra = {}; this.ri = 0; }
  // v6.6 레시피: 0 = 기본, 1~ = 대체 레시피(def.alts). 부산물(byproduct)은 extra에 쌓임
  get recipe() { return this.ri && this.def.alts && this.def.alts[this.ri - 1] ? this.def.alts[this.ri - 1] : this.def; }
  get inputs() { return this.recipe.inputs; }
  get product() { return this.recipe.output; }
  get byproduct() { return this.recipe.byproduct || {}; }
  rate(level = this.level) { return super.rate(level) * (this.recipe.rateMul || 1); }
  setRecipe(ri) { if (ri === this.ri) return; this.ri = ri; this.inventory = {}; this.progress = 0; }
  // v7.8 부산물 칸은 보관량의 RULES.byproductBuffer배 (중간 압박: 몇 분 버티다 멈춤)
  byproductCapacity() { return this.capacity() * RULES.byproductBuffer; }
  extraFull() { return Object.keys(this.byproduct).some(k => (this.extra[k] || 0) >= this.byproductCapacity() - 1e-6); }
  rateBonus() { return MODS.craftRate; }
  inputCapacity() { return this.capacity() * 2; }
  has(k) { return this.inventory[k] || 0; }
  canCraft() { return Object.entries(this.inputs).every(([k, n]) => this.has(k) >= n); }
  get working() { return this.canCraft() && this.output < this.capacity() && !this.extraFull(); }
  inputFill() { return Math.min(...Object.keys(this.inputs).map(k => this.has(k) / this.inputCapacity())); }

  update(dt) {
    const a = this.tickAudit(dt);
    if (!this.working) {
      if (!this.canCraft()) { a.starved += dt; for (const [k, n] of Object.entries(this.inputs)) if (this.has(k) < n) a.lack[k] = (a.lack[k] || 0) + dt; }
      else a.full += dt;
      return;
    }
    this.progress += this.rate() * dt;
    while (this.progress >= 1 && this.working) {
      this.progress -= 1;
      for (const [k, n] of Object.entries(this.inputs)) { this.inventory[k] -= n; STATS.add('used', k, n); }
      this.output += 1; STATS.add('made', this.product, 1);
      for (const [k, n] of Object.entries(this.byproduct)) { this.extra[k] = (this.extra[k] || 0) + n; STATS.add('made', k, n); }
    }
  }

  // 재료는 그 재료를 실은 열차가 내려놓고, 완성품은 그 등급을 실을 수 있는 열차가 가져간다
  visit(train, route) {
    const m = train.orders.mode(this);
    if (m === 'skip') return;
    if (m !== 'load') for (const k in this.inputs) {
      const n = Math.min(train.count(k), Math.floor(this.inputCapacity() - this.has(k)));
      if (n > 0) { this.inventory[k] = this.has(k) + n; train.remove(k, n); }
    }
    const n = m !== 'drop' && train.carries(this.product) ? Math.min(Math.floor(this.output), train.freeFor(this.product)) : 0;
    if (n > 0) { train.add(this.product, n); this.output -= n; }
    if (m !== 'drop') for (const k of Object.keys(this.extra)) { const e = Math.min(Math.floor(this.extra[k]), train.freeFor(k)); if (e > 0) { train.add(k, e); this.extra[k] -= e; } }
  }

  serialize() { return { ...super.serialize(), inventory: { ...this.inventory }, output: this.output, progress: this.progress, extra: { ...this.extra }, ri: this.ri }; }
  restore(o) { super.restore(o); this.inventory = o.inventory || {}; this.output = o.output || 0; this.progress = o.progress || 0; this.extra = o.extra || {}; this.ri = o.ri || 0; }
}

export class City extends Building {
  constructor(type, tiles, profile) {
    super(type, tiles);
    this.profile = profile;
    this.xp = 0; this.cityLevel = 0;   // xp: 누적 판매액(기록용). 레벨은 납품 프로젝트 완성 수
    this.delivered = {};               // 지금 프로젝트에 납품한 양 { 화물: 개수 }
    this.saturation = {};
    this.soldTotal = {}; // v6.6 시대 조건용 누적 판매
  }
  get name() { return this.profile.name; }
  get removable() { return false; }
  get upgradable() { return false; }
  get refund() { return 0; }

  demand(k) { const d = this.profile.demand[k] || 1; return d > 1 ? d + MODS.favorite : d; }
  favorites() { return Object.keys(this.profile.demand).filter(k => this.profile.demand[k] >= 2); }
  saturationOf(k) { return this.saturation[k] ?? 1; }
  price(k) { return CARGO[k].price * this.demand(k) * this.saturationOf(k) * (1 + MODS.sellPrice); }
  get theme() { return this.anchor.territory.type; }
  // 납품 프로젝트 (core/projects.js) — 레벨 n일 때 n번째 프로젝트
  get continent() { return Math.floor(this.anchor.i / (MAP.CONTINENT_STRIDE * MAP.TERRITORY_SIZE)) + 1; }
  get project() { return projectSpec(this.theme, Object.keys(this.profile.demand), this.cityLevel, [...this.profile.name].reduce((a, ch) => a + ch.charCodeAt(0), 0), this.continent); }
  projectProgress() {
    const need = this.project.need; let got = 0, all = 0;
    for (const k in need) { got += Math.min(need[k], this.delivered[k] || 0); all += need[k]; }
    return all ? got / all : 0;
  }
  // 판 화물 중 프로젝트에 필요한 만큼 납품으로 센다. 다 채우면 레벨업
  deliver(k, n, ctx) {
    const need = this.project.need[k];
    if (!need) return 0;
    const d = Math.min(n, need - (this.delivered[k] || 0));
    if (d <= 0) return 0;
    this.delivered[k] = (this.delivered[k] || 0) + d;
    ctx.events.emit('project:delivered', { city: this, cargo: k, count: d });
    const spec = this.project;
    if (Object.entries(spec.need).every(([c, m]) => (this.delivered[c] || 0) >= m)) {
      this.cityLevel++; this.delivered = {};
      ctx.events.emit('city:levelup', { city: this, project: spec });
    }
    return d;
  }

  update(dt) {
    for (const k in this.saturation) this.saturation[k] = Math.min(1, this.saturation[k] + RULES.saturationRecoverPerSec * (1 + MODS.satRecover) * dt);
  }

  // 마을은 판매만: 열차가 실은 화물을 전부 판다 (보관·꺼내기는 저장소 몫)
  visit(train, route, ctx) {
    let income = 0;
    const sold = [];
    if (train.orders.mode(this) === 'skip') return;
    for (const [k, n] of train.entries()) {
      if (!train.orders.allows(this, k)) continue;
      train.remove(k, n);
      STATS.add('sold', k, n);
      this.soldTotal[k] = (this.soldTotal[k] || 0) + n;
      this.deliver(k, n, ctx);
      income += Math.round(this.price(k) * n);
      this.saturation[k] = Math.max(RULES.saturationMin, this.saturationOf(k) - RULES.saturationPerUnit * (1 - MODS.satDrop) * n);
      sold.push(k);
    }
    if (income > 0) {
      this.xp += income;
      ctx.earn(income, this, route);
      for (const k of sold) ctx.events.emit('cargo:sold', { city: this, cargo: k });
    }
  }

  serialize() { return { ...super.serialize(), xp: this.xp, cityLevel: this.cityLevel, delivered: { ...this.delivered }, saturation: { ...this.saturation }, soldTotal: { ...this.soldTotal } }; }
  restore(o) { super.restore(o); this.xp = o.xp || 0; this.cityLevel = o.cityLevel || 0; this.delivered = { ...(o.delivered || {}) }; this.saturation = o.saturation || {}; this.soldTotal = { ...(o.soldTotal || {}) }; }
}

// 저장소: 2칸짜리 거점(허브). 전체 용량 안에서 화물을 보관한다.
// 열차가 들르면 노선 설정대로 화물별로 넣기 → 꺼내기(그 화물 등급을 실을 수 있는 열차만) 순서로 처리한다.
export class Depot extends Building {
  constructor(type, tiles) { super(type, tiles); this.stock = {}; }
  capacity(level = this.level) { return Math.round((this.def.capacityBase + this.def.capacityPerLevel * level) * (1 + MODS.depotCap)); }
  get total() { let n = 0; for (const k in this.stock) n += this.stock[k]; return n; }
  get room() { return Math.max(0, this.capacity() - this.total); }
  stored(k) { return this.stock[k] || 0; }
  update(dt) { this.tickAudit(dt); if (this.room <= 0) this.audit.full += dt; }

  visit(train, route, ctx) {
    let stored = 0;
    for (const [k, n] of train.entries()) {
      if (train.orders.mode(this) !== 'store' || !train.orders.allows(this, k)) continue;
      const m = Math.min(n, this.room);
      if (m > 0) { train.remove(k, m); this.stock[k] = this.stored(k) + m; stored += m; }
    }
    for (const k of Object.keys(this.stock)) {
      if (train.orders.mode(this) !== 'take' || !train.carries(k) || !train.orders.allows(this, k)) continue;
      const m = Math.min(this.stored(k), train.freeFor(k));
      if (m > 0) { train.add(k, m); this.stock[k] -= m; if (!this.stock[k]) delete this.stock[k]; }
    }
    if (stored && ctx) ctx.events.emit('depot:stored', { depot: this, count: stored });
  }

  serialize() { return { ...super.serialize(), stock: { ...this.stock }, lane: this.lane || null, ship: this.ship || null }; }
  restore(o) { super.restore(o); this.stock = { ...(o.stock || {}) }; this.lane = o.lane || null; this.ship = o.ship || null; }
}

// v7.9 대형 시설: 열차와 상관없이 전체에 효과. 레벨 0 = 지은 상태(효과 1단계), 업그레이드마다 효과 +1단계
export class Facility extends Building {
  get tier() { return this.level + 1; }
  get maxTier() { return this.def.max || FACILITY_MAX; }
  get atMax() { return this.tier >= this.maxTier; }
  upgradeCost() { return Math.round(this.def.cost * Math.pow(this.def.growth || 2, this.level + 1)); }
  fxAt(tier = this.tier) { return Object.fromEntries(Object.entries(this.def.fx || {}).map(([k, v]) => [k, v * tier])); }
  update() {}
  visit() {}
}

const BUILDING_CLASSES = { producer: Producer, processor: Processor, city: City, depot: Depot, facility: Facility };

export class BuildingFactory {
  create(type, tiles, extra) {
    const Cls = BUILDING_CLASSES[BUILDINGS[type].kind];
    return new Cls(type, tiles, extra);
  }
}
