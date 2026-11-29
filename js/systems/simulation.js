import { STATS } from '../core/stats.js';
// 게임 시간 진행. 낮에만 흐른다(DayCycle). 실시간 프레임과 테스트용 빨리 감기가 같은 경로를 쓴다.
export class Clock { constructor() { this.now = 0; this.speed = 1; this.paused = false; } }

export class Simulation {
  constructor({ clock, registry, routes, income, wallet, events, cycle = null, shipping = null }) {
    Object.assign(this, { clock, registry, routes, income, wallet, events, cycle, shipping });
    this.visitContext = {
      events,
      earn: (amount, building, route) => {
        wallet.earn(amount);
        income.record(amount, route);
        events.emit('income', { amount, building, route });
      },
    };
  }

  step(dt) {
    STATS.tick(dt);
    this.clock.now += dt;
    for (const b of this.registry.all()) b.update(dt);
    this.routes.update(dt, this.visitContext);
    if (this.shipping) this.shipping.update(dt);
    this.income.trim();
  }

  // 실시간 프레임: 속도 배율 적용, 작은 간격으로 쪼개 정확도 확보
  frame(realDt) {
    if (this.clock.paused) return;
    let dt = Math.min(0.1, realDt) * this.clock.speed;
    if (this.cycle) this.cycle.advance(dt); // 낮밤 연출 시계
    const steps = Math.ceil(dt / 0.05);
    for (let k = 0; k < steps; k++) this.step(dt / steps);
  }

  // 빨리 감기(테스트·디버그용): 큰 간격으로 빠르게, 낮/밤과 상관없이
  fastForward(seconds) {
    const steps = Math.ceil(seconds / 0.5), dt = seconds / steps;
    for (let k = 0; k < steps; k++) this.step(dt);
  }
}
