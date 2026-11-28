// 영토 해금 비용과 해금.
import { RULES } from '../core/config.js';

export class TerritoryService {
  constructor({ world, wallet, events }) { Object.assign(this, { world, wallet, events }); }
  cost() { return Math.round(RULES.territoryBaseCost * Math.pow(RULES.territoryCostGrowth, this.world.ownedCount() - 1)); }
  canUnlock(T) { return this.world.isAdjacentToOwned(T); }
  unlock(T) {
    if (!this.canUnlock(T)) return { ok: false, reason: '보유 영토와 맞닿아야 해금할 수 있어요' };
    const cost = this.cost();
    if (!this.wallet.spend(cost)) return { ok: false, reason: `골드가 부족해요 (${cost}G)` };
    T.owned = true;
    this.events.emit('territory:unlocked', T);
    return { ok: true, cost };
  }
}
