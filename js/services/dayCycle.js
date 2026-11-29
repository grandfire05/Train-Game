// 낮밤 (v5.0): 배경 연출만. 게임 규칙(짓기·정산·유지비)과는 아무 상관이 없다.
// 게임 시간 기준 낮 150초 + 밤 90초. 배속·일시정지를 따라 흐르고, 해 질 녘·새벽은 부드럽게 바뀐다.
import { RULES } from '../core/config.js';

const FADE = 15; // 해 질 녘·새벽 길이(초)

export class DayCycle {
  constructor({ events }) { this.events = events; this.day = 1; this.t = 0; }

  get length() { return RULES.daySec + RULES.nightSec; }
  get isNight() { return this.t >= RULES.daySec; }
  get isDay() { return !this.isNight; }
  get phase() { return this.isNight ? 'night' : 'day'; }
  // 0 = 낮, 1 = 밤. 해 질 녘(낮 마지막 15초)엔 노을, 새벽(낮 처음 15초)엔 밝아짐
  darkness() {
    const d = RULES.daySec, t = this.t;
    if (t >= d) return 1;
    if (t > d - FADE) return (t - (d - FADE)) / FADE;
    if (t < FADE && this.day > 1) return 1 - t / FADE;
    return 0;
  }
  get dusk() { const d = RULES.daySec; return this.t > d - FADE && this.t < d; }

  advance(dt) {
    const wasNight = this.isNight;
    this.t += dt;
    if (!wasNight && this.isNight) this.events.emit('night:started', this.day);
    while (this.t >= this.length) { this.t -= this.length; this.day++; this.events.emit('day:started', this.day); }
    return dt;
  }

  serialize() { return { day: this.day, t: this.t }; }
  restore(o) { if (!o) return; this.day = o.day || 1; this.t = Math.min(o.t || 0, this.length - 0.01); }
}
