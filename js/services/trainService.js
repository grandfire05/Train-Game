// 열차 구매·판매와 배치 위치 결정.
import { RULES } from '../core/config.js';
import { Train } from '../model/train.js';
import { mod } from '../core/util.js';

export class TrainService {
  constructor({ routes, wallet, events }) { Object.assign(this, { routes, wallet, events }); }

  cost() { return Math.round(RULES.trainBaseCost * Math.pow(RULES.trainCostGrowth, this.routes.trainCount())); }

  check(route) {
    if (!route.connected) return '마을과 이어진 선로에만 열차를 넣을 수 있어요';
    if (route.trains.length >= route.maxTrains)
      return route.maxTrains === 1 ? '갈래길·왕복 구간이 있는 노선은 열차 1대만 다닐 수 있어요' : '이 노선엔 열차를 더 넣을 공간이 없어요';
    if (this.placement(route) === null) return '열차 사이 간격이 부족해요';
    if (!this.wallet.canAfford(this.cost())) return `골드가 부족해요 (${this.cost()}G)`;
    return null;
  }

  placement(route) {
    const n = route.trip.length;
    if (!route.trains.length) return 0;
    const pos = route.trains.map(t => mod(t.s, n)).sort((a, b) => a - b);
    let best = -1, at = 0;
    pos.forEach((a, i) => { const b = i + 1 < pos.length ? pos[i + 1] : pos[0] + n; if (b - a > best) { best = b - a; at = a + (b - a) / 2; } });
    return best < RULES.trainGap * 2 ? null : at % n;
  }

  add(route) {
    const reason = this.check(route);
    if (reason) return { ok: false, reason };
    const cost = this.cost();
    this.wallet.spend(cost);
    const train = new Train(this.placement(route), cost);
    route.trains.push(train);
    this.events.emit('train:added', { route, train });
    return { ok: true, train, cost };
  }

  removeLast(route) {
    const train = route.trains.pop();
    if (!train) return 0;
    this.wallet.earn(train.paid);
    this.events.emit('train:removed', { route, train });
    return train.paid;
  }
}
