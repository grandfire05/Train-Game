// 노선 설정: 도는 방향과 저장소에서의 화물 처리.
export class RouteService {
  constructor({ routes, events }) { Object.assign(this, { routes, events }); }
  flip(route) { return this.routes.flip(route); }
  // v7.1 운행 설정은 열차마다
  setOrder(route, train, b, rule) { train.orders.set(b, rule); this.events.emit('routes:changed'); }
  copyOrders(route, train) { for (const t of route.trains) if (t !== train) t.orders = train.orders.copy(); this.events.emit('routes:changed'); }
  resetOrders(route, train) { train.orders.map = {}; this.events.emit('routes:changed'); }
}
