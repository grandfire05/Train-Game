// 애플리케이션 계층: 사용자 의도 하나 = 메서드 하나. 도메인 서비스 호출 + 실행 취소 등록 + 알림을 묶는다.
// UI와 입력 도구는 이 클래스만 알면 된다 (ISP: 화면은 도메인 서비스 세부를 모름).
import { formatGold } from '../core/util.js';

export class Commands {
  constructor({ services, registry, routes, undo, notify, view }) {
    Object.assign(this, { s: services, registry, routes, undo, notify, view });
  }



  // 선로망이 바뀐 뒤 선택 중인 노선을 새 노선 객체로 바꿔 끼운다
  refreshSelection() {
    const sel = this.view.selection;
    if (sel && sel.kind === 'route') {
      const r = this.routes.routeById(sel.ref.id);
      this.view.select(r ? { kind: 'route', ref: r } : null);
    }
  }

  build(type, tile, orient = 'i') {
    const r = this.s.build.build(type, tile, orient);
    if (!r.ok) { this.notify(r.reason, 'bad'); return null; }
    const b = r.building;
    this.undo.push(`${b.name} 건설`, () => this.registry.all().includes(b) && this.removeBuilding(b));
    this.notify(r.warn || `${b.name} 건설 (−${b.refund}G)`, r.warn ? 'warn' : 'good');
    return b;
  }

  layTrack(path, cost) {
    const r = this.s.track.lay(path, cost);
    if (!r.ok) { this.notify(r.reason, 'bad'); return; }
    this.undo.push('선로 깔기', () => { this.s.track.undoLay(r.added); this.refreshSelection(); return true; });
    const route = path.map(t => t.route).find(r => r && r.connected);
    if (route && !this.view.selection) this.view.select({ kind: 'route', ref: route });
    this.refreshSelection();
    this.notify(route ? `선로 깔기 (−${cost}G) · ${route.kindLabel} 노선` : `선로 깔기 (−${cost}G) · 마을과 이어야 열차가 다녀요`, route ? 'good' : 'warn');
  }

  removeTrack(tiles) {
    if (!tiles.length) return;
    const refund = this.s.track.remove(tiles);
    this.undo.clear();
    this.refreshSelection();
    this.notify(`선로 ${tiles.length}칸 철거 · +${formatGold(refund)}G 환불`, 'good');
  }

  // v5.0 열차 = 화물칸 묶음 (종류 없음). 새 열차는 화물칸 1칸 값, 기관차는 자동
  addTrain(route) {
    const r = this.s.train.addTrain(route);
    if (!r.ok) { this.notify(r.reason, 'bad'); return null; }
    this.undo.push('열차 추가', () => this.s.train.removeWagon(route, r.train) > 0);
    this.notify(`새 열차 (화물칸 1칸, −${formatGold(r.cost)}G)`, 'good');
    return r;
  }
  addWagon(route, train) {
    const r = this.s.train.addWagon(route, train);
    if (!r.ok) { this.notify(r.reason, 'bad'); return null; }
    this.undo.push('화물칸 추가', () => this.s.train.removeWagon(route, r.train) > 0);
    this.notify(`화물칸 +1 → ${r.train.wagons}칸 (−${formatGold(r.cost)}G)`, 'good');
    return r;
  }
  removeWagon(route, train) {
    const refund = this.s.train.removeWagon(route, train);
    if (refund) this.notify(`화물칸 −1 → ${train.wagons ? `${train.wagons}칸` : '열차 회수'} · +${formatGold(refund)}G`, 'good');
  }

  demolish(b) {
    if (!b.removable) { this.notify('마을은 철거할 수 없어요', 'bad'); return; }
    this.removeBuilding(b);
    if (this.view.isSelected(b)) this.view.select(null);
    this.notify(`${b.name} 철거 · +${b.refund}G 환불`, 'good');
  }

  upgrade(b) {
    const cost = b.upgradeCost();
    if (b.kind === 'facility' && b.atMax) { this.notify(`${b.name}은 이미 최고 레벨이에요`, 'bad'); return; }
    if (b.kind !== 'facility' && !this.s.skills.unlocked('upgrade')) { this.notify('연구 「정비 공장」을 마치면 업그레이드할 수 있어요', 'bad'); return; }
    if (!this.s.build.upgrade(b)) { this.notify(`골드가 부족해요 (${formatGold(cost)}G)`, 'bad'); return; }
    this.notify(b.kind === 'facility' ? `${b.name} 레벨 ${b.tier} · ${b.def.effect} 하나 더` : `${b.name} 레벨 ${b.level + 1}`, 'good');
  }

  unlock(T) {
    const r = this.s.territory.unlock(T);
    if (!r.ok) { this.notify(r.reason, 'bad'); return; }
    this.notify(`${T.name} 영토 해금! (개척권 −${r.cost})`, 'good');
  }

  flip(route) {
    if (this.s.route.flip(route)) this.notify('갈림길에서 반대쪽부터 돌아요', 'info');
  }

  // 거점(저장소)을 없애면 그쪽으로 이어진 선로 연결도 끊고 노선을 다시 계산한다
  removeBuilding(b) {
    if (!this.s.build.demolish(b)) return false;
    if (b.isHub) { this.s.track.detachHub(b); this.refreshSelection(); }
    return true;
  }

  advanceEra() {
    const r = this.s.eras.advance(this.s.skills);
    if (!r.ok) this.notify(r.reason, 'warn');
    return r.ok;
  }
  // v6.9 레시피 바꾸기도 명령으로 (정보 창이 모델을 직접 바꾸지 않게)
  setRecipe(b, ri) {
    if (!b.def.alts || ri < 0 || ri > b.def.alts.length) return false;
    const alt = ri ? b.def.alts[ri - 1] : null;
    if (alt && alt.unlock && !this.s.skills.unlocked(alt.unlock)) { this.notify('연구가 필요해요', 'warn'); return false; }
    b.setRecipe(ri); this.notify(`레시피: ${alt ? alt.name : '기본'}`, 'info');
    return true;
  }
  setLane(port, lane) { port.lane = lane; port.ship = null; this.notify(lane ? '항로를 정했어요' : '항로를 없앴어요', 'info'); }
  setOrder(route, train, b, rule) { this.s.route.setOrder(route, train, b, rule); }
  copyOrders(route, train) { this.s.route.copyOrders(route, train); this.notify(`열차 ${route.trains.length}대 모두 같은 운행 설정`, 'good'); }
  resetOrders(route, train) { this.s.route.resetOrders(route, train); }

  undoLast() {
    const label = this.undo.undo();
    this.notify(label ? `실행 취소: ${label}` : '되돌릴 작업이 없어요', label ? 'info' : 'bad');
  }


  explore(bi, bj, theme) {
    const r = this.s.expansion.explore(bi, bj, theme);
    if (!r.ok) { this.notify(r.reason, 'bad'); return false; }
    return true;
  }
}
