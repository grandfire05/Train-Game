// 건물 목록 보관소. 조회만 제공하고 규칙은 서비스가 맡는다.
export class BuildingRegistry {
  constructor() { this.items = []; }
  add(b) { this.items.push(b); return b; }
  remove(b) { this.items = this.items.filter(x => x !== b); b.detach(); }
  all() { return this.items; }
  ofKind(kind) { return this.items.filter(b => b.kind === kind); }
  cities() { return this.ofKind('city'); }
  // 노선 출발 우선순위: 마을 먼저, 그다음 지은 순서대로 저장소
  hubs() { return [...this.ofKind('city'), ...this.ofKind('depot')]; }
}
