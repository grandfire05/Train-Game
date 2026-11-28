// 건물 목록 보관소. 조회만 제공하고 규칙은 서비스가 맡는다.
export class BuildingRegistry {
  constructor() { this.items = []; }
  add(b) { this.items.push(b); return b; }
  remove(b) { this.items = this.items.filter(x => x !== b); b.detach(); }
  all() { return this.items; }
  ofKind(kind) { return this.items.filter(b => b.kind === kind); }
  cities() { return this.ofKind('city'); }
}
