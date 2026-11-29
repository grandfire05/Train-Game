// 영토 해금 (v5.2): 골드가 아니라 「개척권」으로. 개척권은 납품 프로젝트를 완성할 때마다 +1.
// 저장할 것 없이 계산: 번 개척권 = 시작 + 마을 레벨 합 × 프로젝트당, 쓴 개척권 = 산 영토 수
import { RULES } from '../core/config.js';

export class TerritoryService {
  constructor({ world, registry, events }) { Object.assign(this, { world, registry, events }); }

  earned() { return RULES.startPermits + this.registry.cities().reduce((n, c) => n + c.cityLevel, 0) * RULES.permitsPerProject; }
  used() { return this.world.ownedCount() - 1; }
  get permits() { return Math.max(0, this.earned() - this.used()); }
  cost() { return 1; }
  canAfford() { return this.permits >= this.cost(); }
  canUnlock(T) { return this.world.isAdjacentToOwned(T); }
  isNewTheme(T) { return !this.world.territories.some(x => x.owned && x.type === T.type); }

  unlock(T) {
    if (!this.canUnlock(T)) return { ok: false, reason: '보유 영토와 맞닿아야 해금할 수 있어요' };
    if (!this.canAfford()) return { ok: false, reason: '개척권이 없어요 — 마을의 납품 프로젝트를 완성하면 +1' };
    const newTheme = this.isNewTheme(T);
    T.owned = true;
    this.events.emit('territory:unlocked', T);
    return { ok: true, cost: this.cost(), newTheme };
  }
}
