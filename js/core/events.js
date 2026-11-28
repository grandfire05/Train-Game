// 도메인과 UI를 느슨하게 잇는 이벤트 버스. 발행자는 구독자를 모른다 (DIP).

export class EventBus {
  constructor() { this.handlers = new Map(); }

  on(name, fn) {
    if (!this.handlers.has(name)) this.handlers.set(name, []);
    this.handlers.get(name).push(fn);
    return () => this.off(name, fn);
  }

  off(name, fn) {
    const list = this.handlers.get(name);
    if (list) this.handlers.set(name, list.filter(f => f !== fn));
  }

  emit(name, payload) {
    for (const fn of this.handlers.get(name) || []) fn(payload);
  }
}
