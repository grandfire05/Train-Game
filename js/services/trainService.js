// 열차 구매·회수와 배치 위치 결정.
// - 가격: 종류별 기본가 × 1.5^(전체 보유 열차 수)
// - 보유 한도: 기본 3대 + 해금한 영토마다 1대 + 새 테마 구역마다 3대 (종류·노선 무관 전체)
// - 노선 한도: 왕복선 1대, 순환선은 길이에 따라 (Route.maxTrains)
import { RULES, TRAIN_TYPES } from '../core/config.js';
import { Train } from '../model/train.js';
import { mod } from '../core/util.js';
import { MODS } from '../core/skills.js';

export class TrainService {
  constructor({ routes, wallet, events, world }) { Object.assign(this, { routes, wallet, events, world }); }

  get owned() { return this.routes.trainCount(); }
  get fleetLimit() {
    return RULES.fleetBase + RULES.fleetPerTerritory * Math.max(0, this.world.ownedCount() - 1) + RULES.fleetPerTheme * Math.max(0, this.world.ownedThemes() - 1) + MODS.fleet;
  }
  cost(type = 'raw') { return Math.round(TRAIN_TYPES[type].cost * Math.pow(1 + RULES.trainCostStep * this.owned, 2) * (1 - MODS.trainDiscount)); }

  check(route, type = 'raw') {
    if (!route.connected) return '마을이나 저장소와 이어진 선로에만 열차를 넣을 수 있어요';
    if (this.owned >= this.fleetLimit) return `열차 보유 한도 ${this.fleetLimit}대를 다 썼어요. 영토를 해금하면 늘어나요 (새 테마 구역은 더 많이)`;
    if (route.trains.length >= route.maxTrains)
      return route.isLoop ? `이 순환선은 최대 ${route.maxTrains}대예요 (${RULES.loopTilesPerTrain}칸마다 1대)` : '왕복선(되돌아오는 구간이 있는 노선)은 열차 1대만 다닐 수 있어요';
    if (this.placement(route) === null || this.crowded(route, type)) return '열차 사이 간격이 부족해요 (노선을 늘려 보세요)';
    if (!this.wallet.canAfford(this.cost(type))) return `골드가 부족해요 (${this.cost(type)}G)`;
    return null;
  }

  // 모든 열차 길이 + 간격의 합이 운행 경로보다 길면 서로 막혀 멈춘다
  crowded(route, type) {
    const len = t => (t.cars + 1) * 0.5 + 0.5;
    const total = route.trains.reduce((a, t) => a + len(t), 0) + len({ cars: TRAIN_TYPES[type].cars + MODS.trainCars });
    return total > route.trip.length;
  }

  placement(route) {
    const n = route.trip.length;
    if (!route.trains.length) return 0;
    const pos = route.trains.map(t => mod(t.s, n)).sort((a, b) => a - b);
    let best = -1, at = 0;
    pos.forEach((a, i) => { const b = i + 1 < pos.length ? pos[i + 1] : pos[0] + n; if (b - a > best) { best = b - a; at = a + (b - a) / 2; } });
    return best < RULES.trainGap * 2 ? null : at % n;
  }

  add(route, type = 'raw') {
    const reason = this.check(route, type);
    if (reason) return { ok: false, reason };
    const cost = this.cost(type);
    this.wallet.spend(cost);
    const train = new Train(type, this.placement(route), cost);
    route.trains.push(train);
    this.events.emit('train:added', { route, train });
    return { ok: true, train, cost };
  }

  // 지정 종류(없으면 아무거나)의 마지막 열차를 회수하고 산 값 그대로 환불
  remove(route, train) {
    const k = route.trains.indexOf(train);
    if (k < 0) return 0;
    route.trains.splice(k, 1);
    this.wallet.earn(train.paid);
    this.events.emit('train:removed', { route, train });
    return train.paid;
  }

  removeLast(route, type = null) {
    const list = type ? route.trainsOf(type) : route.trains;
    return list.length ? this.remove(route, list[list.length - 1]) : 0;
  }
}
