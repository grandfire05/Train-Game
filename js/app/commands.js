// 애플리케이션 계층: 사용자 의도 하나 = 메서드 하나. 도메인 서비스 호출 + 실행 취소 등록 + 알림을 묶는다.
// UI와 입력 도구는 이 클래스만 알면 된다 (ISP: 화면은 도메인 서비스 세부를 모름).
import { formatGold } from '../core/util.js';

export class Commands {
  constructor({ services, registry, routes, undo, notify, view }) {
    Object.assign(this, { s: services, registry, routes, undo, notify, view });
  }

  // 짓기·사기·철거는 밤에만 (dayGate는 main에서 꽂아 준다)
  nightOnly() {
    const reason = this.dayGate && this.dayGate();
    if (reason) this.notify(reason, 'warn');
    return !!reason;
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
    if (this.nightOnly()) return null;
    const r = this.s.build.build(type, tile, orient);
    if (!r.ok) { this.notify(r.reason, 'bad'); return null; }
    const b = r.building;
    this.undo.push(`${b.name} 건설`, () => this.registry.all().includes(b) && this.removeBuilding(b));
    this.notify(r.warn || `${b.name} 건설 (−${b.refund}G)`, r.warn ? 'warn' : 'good');
    return b;
  }

  layTrack(path, cost) {
    if (this.nightOnly()) return null;
    const r = this.s.track.lay(path, cost);
    if (!r.ok) { this.notify(r.reason, 'bad'); return; }
    this.undo.push('선로 깔기', () => { this.s.track.undoLay(r.added); this.refreshSelection(); return true; });
    const route = path.map(t => t.route).find(r => r && r.connected);
    if (route && !this.view.selection) this.view.select({ kind: 'route', ref: route });
    this.refreshSelection();
    this.notify(route ? `선로 깔기 (−${cost}G) · ${route.kindLabel} 노선` : `선로 깔기 (−${cost}G) · 마을과 이어야 열차가 다녀요`, route ? 'good' : 'warn');
  }

  removeTrack(tiles) {
    if (this.nightOnly()) return null;
    if (!tiles.length) return;
    const refund = this.s.track.remove(tiles);
    this.undo.clear();
    this.refreshSelection();
    this.notify(`선로 ${tiles.length}칸 철거 · +${formatGold(refund)}G 환불`, 'good');
  }

  addTrain(route, type = 'raw') {
    if (this.nightOnly()) return null;
    const r = this.s.train.add(route, type);
    if (!r.ok) { this.notify(r.reason, 'bad'); return; }
    this.undo.push(`${r.train.def.name} 배치`, () => this.s.train.remove(route, r.train) > 0);
    this.notify(`${r.train.def.name} 배치 (−${formatGold(r.cost)}G)`, 'good');
  }

  removeTrain(route, type = null) {
    if (this.nightOnly()) return null;
    const refund = this.s.train.removeLast(route, type);
    if (refund) this.notify(`열차 회수 · +${formatGold(refund)}G`, 'good');
  }

  demolish(b) {
    if (this.nightOnly()) return null;
    if (!b.removable) { this.notify('마을은 철거할 수 없어요', 'bad'); return; }
    this.removeBuilding(b);
    if (this.view.isSelected(b)) this.view.select(null);
    this.notify(`${b.name} 철거 · +${b.refund}G 환불`, 'good');
  }

  upgrade(b) {
    if (this.nightOnly()) return null;
    const cost = b.upgradeCost();
    if (!this.s.skills.unlocked('upgrade')) { this.notify('기술 「정비 공장」을 배우면 업그레이드할 수 있어요', 'bad'); return; }
    if (!this.s.build.upgrade(b)) { this.notify(`골드가 부족해요 (${formatGold(cost)}G)`, 'bad'); return; }
    this.notify(`${b.name} 레벨 ${b.level + 1}`, 'good');
  }

  unlock(T) {
    if (this.nightOnly()) return null;
    const r = this.s.territory.unlock(T);
    if (!r.ok) { this.notify(r.reason, 'bad'); return; }
    this.notify(`${T.name} 영토 해금! (−${formatGold(r.cost)}G)`, 'good');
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

  setDepotMode(route, depot, cargo, mode) { this.s.route.setDepotMode(route, depot, cargo, mode); }

  undoLast() {
    if (this.nightOnly()) return null;
    const label = this.undo.undo();
    this.notify(label ? `실행 취소: ${label}` : '되돌릴 작업이 없어요', label ? 'info' : 'bad');
  }

  clearTerrain(tile) {
    if (this.nightOnly()) return null;
    const r = this.s.terrain.clear(tile);
    if (!r.ok) { this.notify(r.reason, 'bad'); return false; }
    this.notify(`${r.from}을(를) 평지로 정리했어요 (−${formatGold(r.cost)}G)`, 'good');
    return true;
  }

  explore(bi, bj, theme) {
    if (this.nightOnly()) return null;
    const r = this.s.expansion.explore(bi, bj, theme);
    if (!r.ok) { this.notify(r.reason, 'bad'); return false; }
    return true;
  }
}
