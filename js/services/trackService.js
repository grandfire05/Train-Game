// 선로 깔기·걷기(환불 포함). 선로망이 바뀌면 노선을 다시 계산하고, 자리를 잃은 열차는 환불한다.
import { RULES } from '../core/config.js';

export class TrackService {
  constructor({ network, routes, registry, wallet, events }) { Object.assign(this, { network, routes, registry, wallet, events }); }

  lay(path, cost) {
    if (!this.wallet.spend(cost)) return { ok: false, reason: `골드가 부족해요 (${cost}G)` };
    const added = this.network.commit(path);
    const refund = this.afterChange();
    this.events.emit('track:laid', { path, added });
    return { ok: true, added, refund };
  }

  // 방해 지형 위 선로 칸 (추가 비용 환불 계산용)
  passTiles(tiles) { return tiles.filter(t => t && t.passCost && t.hasTrack); }
  passRefund(before) { return before.filter(t => !t.hasTrack).reduce((a, t) => a + t.passCost, 0); }
  around(tiles) { const out = new Set(); for (const t of tiles) { if (!t) continue; out.add(t); for (let d = 0; d < 4; d++) out.add(this.network.world.neighbor(t, d)); } return [...out].filter(Boolean); }

  undoLay(added) {
    const before = this.passTiles(this.around(added.map(([a]) => a)));
    this.network.revert(added);
    this.wallet.earn(added.length * RULES.trackCost + this.passRefund(before));
    return this.afterChange();
  }

  // 칸들의 선로 걷기. 그 위 가공 시설도 함께 철거·환불
  remove(tiles) {
    let refund = 0;
    for (const t of tiles) {
      const b = t.building;
      if (b && b.kind === 'processor') { refund += b.refund; this.registry.remove(b); }
    }
    const before = this.passTiles(this.around(tiles));
    refund += this.network.clear(tiles) * RULES.trackCost;
    refund += this.passRefund(before);
    this.wallet.earn(refund);
    const trainRefund = this.afterChange();
    this.events.emit('track:removed', { tiles });
    return refund + trainRefund;
  }

  // 거점 철거: 거점 칸을 향한 이웃 선로의 연결을 끊고 환불
  detachHub(b) {
    const before = this.passTiles(this.around(b.tiles));
    const n = this.network.detach(b.tiles);
    this.wallet.earn(n * RULES.trackCost + this.passRefund(before));
    return this.afterChange();
  }

  // 노선 재계산 후 자리를 잃은 열차 환불액
  afterChange() {
    const overflow = this.routes.recompute();
    const refund = overflow.reduce((a, t) => a + t.paid.reduce((x, y) => x + y, 0), 0);
    if (refund) { this.wallet.earn(refund); this.events.emit('trains:refunded', { count: overflow.length, refund }); }
    return refund;
  }
}
