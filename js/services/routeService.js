// 노선 설정: 도는 방향과 마을 도착 시 화물 처리.
export class RouteService {
  constructor({ routes, events }) { Object.assign(this, { routes, events }); }
  flip(route) { return this.routes.flip(route); }
  setMode(route, cargo, mode) { route.setMode(cargo, mode); this.events.emit('routes:changed'); }
}
