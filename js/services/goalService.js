// 튜토리얼 겸 목표. 도메인 이벤트만 듣고 완료를 판정한다.
import { GOALS } from '../core/config.js';

export class GoalService {
  constructor({ events, registry, routes }) {
    this.events = events; this.registry = registry; this.routes = routes;
    this.done = new Set();
    const complete = id => this.complete(id);
    events.on('building:built', b => { if (b.type === 'mine') complete('mine'); this.checkConnected(); });
    events.on('routes:changed', () => { this.checkConnected(); if (this.routes && this.routes.connectedRoutes.length) complete('route'); });
    events.on('train:added', () => complete('train'));
    events.on('territory:unlocked', () => complete('territory'));
    events.on('depot:stored', () => complete('depot'));
    events.on('cargo:sold', ({ city, cargo }) => {
      if (cargo === 'iron') complete('iron');
      if (city.demand(cargo) > 1) complete('demand');
      if (cargo === 'machine' || cargo === 'furniture') complete('advanced');
    });
  }

  checkConnected() { if (this.registry.ofKind('producer').some(b => b.connected)) this.complete('connect'); }

  complete(id) {
    if (this.done.has(id)) return;
    this.done.add(id);
    this.events.emit('goal:completed', GOALS.find(g => g.id === id));
  }

  current() { return GOALS.find(g => !this.done.has(g.id)) || null; }
  progress() { return { done: this.done.size, total: GOALS.length }; }
  list() { return GOALS.map(g => ({ ...g, done: this.done.has(g.id) })); }
}
