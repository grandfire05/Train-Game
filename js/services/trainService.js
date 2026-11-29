// 열차·화물칸 사기와 빼기 (v5.0). 열차 종류·전체 보유 한도 없음.
// - 한도는 화물칸 기준: 노선마다 운행 경로 1칸당 1칸 (Route.maxWagons), 전체는 영토에 따라 (limit)
// - 열차 수: 순환선은 간격만 맞으면 여러 대, 왕복선은 1대
// - 새 열차 = 화물칸 1칸 값만 내면 기관차는 자동으로 붙는다
// - 열차마다 화물칸 1~20칸. 마지막 칸을 빼면 그 열차는 사라진다
// - 화물칸 값 = 20 + 3 × (지금 가진 화물칸 수) × (1 − 기술 할인). 빼면 그 칸에 낸 값을 그대로 환불
import { RULES } from '../core/config.js';
import { UNLOCKED } from '../core/skills.js';
import { Train } from '../model/train.js';
import { mod } from '../core/util.js';
import { MODS } from '../core/skills.js';

export class TrainService {
  constructor({ routes, wallet, events, world }) { Object.assign(this, { routes, wallet, events, world }); }

  get owned() { return this.routes.routes.reduce((a, r) => a + r.wagons, 0); }
  // 전체 화물칸 한도 (예전 열차 보유 한도 자리)
  get limit() {
    const base = RULES.wagonBase + RULES.wagonPerTerritory * Math.max(0, this.world.ownedCount() - 1) + RULES.wagonPerTheme * Math.max(0, this.world.ownedThemes() - 1) + MODS.fleet * 4;
    return Math.floor(base * (1 + MODS.fleetPct)); // v7.9 조차장: 한도의 %
  }
  // 화물칸 한 칸 더 붙일 수 있나 (노선·전체 한도)
  wagonRoom(route) {
    if (this.owned >= this.limit) return `화물칸 전체 한도 ${this.limit}칸을 다 썼어요. 영토를 해금하면 늘어나요 (새 지역은 더 많이)`;
    if (route.wagons >= route.maxWagons) return `이 노선은 화물칸 ${route.maxWagons}칸까지예요 (운행 경로 1칸당 1칸)`;
    return null;
  }
  cost() { return Math.round((RULES.wagonCost + RULES.wagonCostStep * this.owned) * (1 - MODS.trainDiscount)); }
  // 모든 열차 길이 + 간격의 합이 운행 경로보다 길면 서로 막혀 멈춘다
  fits(route, extra) { return route.trains.reduce((a, t) => a + t.length, 0) + extra <= route.trip.length; }
  money() { return this.wallet.canAfford(this.cost()) ? null : `골드가 부족해요 (${this.cost()}G)`; }

  checkTrain(route) {
    if (!route.connected) return '마을이나 저장소와 이어진 선로에만 열차를 넣을 수 있어요';
    if (route.trains.length >= route.maxTrains) return '왕복선(되돌아오는 구간이 있는 노선)은 열차 1대만 다닐 수 있어요';
    const room = this.wagonRoom(route); if (room) return room;
    if (this.placement(route) === null || !this.fits(route, 1.5)) return '열차 사이 간격이 부족해요 (노선을 늘려 보세요)';
    return this.money();
  }
  checkWagon(route, train) {
    if (!train) return this.checkTrain(route);
    const max = RULES.maxWagons + MODS.trainLength;
    if (train.wagons >= max) return `열차 하나에 화물칸은 최대 ${max}칸이에요`;
    const room = this.wagonRoom(route); if (room) return room;
    if (!this.fits(route, 0.5)) return '열차가 너무 길어져요 (노선을 늘리거나 열차를 줄여 보세요)';
    return this.money();
  }

  placement(route) {
    const n = route.trip.length;
    if (!route.trains.length) return 0;
    const pos = route.trains.map(t => mod(t.s, n)).sort((a, b) => a - b);
    let best = -1, at = 0;
    pos.forEach((a, i) => { const b = i + 1 < pos.length ? pos[i + 1] : pos[0] + n; if (b - a > best) { best = b - a; at = a + (b - a) / 2; } });
    return best < RULES.trainGap * 2 ? null : at % n;
  }

  // 새 열차 (화물칸 1칸, 기관차는 자동)
  addTrain(route) {
    const reason = this.checkTrain(route);
    if (reason) return { ok: false, reason };
    const cost = this.cost();
    this.wallet.spend(cost);
    const train = new Train(this.placement(route));
    train.paid.push(cost);
    // 새 열차는 같은 노선 마지막 열차의 운행 설정을 이어받는다
    const last = route.trains[route.trains.length - 1]; if (last) train.orders = last.orders.copy();
    route.trains.push(train);
    this.events.emit('train:added', { route, train, fresh: true });
    return { ok: true, train, cost };
  }

  addWagon(route, train) {
    if (!train) return this.addTrain(route);
    const reason = this.checkWagon(route, train);
    if (reason) return { ok: false, reason };
    const cost = this.cost();
    this.wallet.spend(cost);
    train.paid.push(cost);
    this.events.emit('train:added', { route, train, fresh: false });
    return { ok: true, train, cost };
  }

  removeWagon(route, train) {
    if (!train || !train.wagons) return 0;
    const refund = train.paid.pop();
    this.wallet.earn(refund);
    if (!train.wagons) route.trains.splice(route.trains.indexOf(train), 1);
    else train.trim();
    this.events.emit('train:removed', { route, train });
    return refund;
  }
}
