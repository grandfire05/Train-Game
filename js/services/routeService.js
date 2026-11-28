// 노선 설정: 도는 방향과 저장소에서의 화물 처리.
export class RouteService {
  constructor({ routes, events }) { Object.assign(this, { routes, events }); }
  flip(route) { return this.routes.flip(route); }
  setDepotMode(route, depot, cargo, mode) { route.setDepotMode(depot, cargo, mode); this.events.emit('routes:changed'); }
}
