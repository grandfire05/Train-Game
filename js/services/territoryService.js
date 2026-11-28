// 영토 해금 비용과 해금. 비용 = 기본 × 증가율^(지금까지 산 영토 수) × (1 − 기술 할인)
import { RULES } from '../core/config.js';
import { discount } from '../core/skills.js';

export class TerritoryService {
  constructor({ world, wallet, events }) { Object.assign(this, { world, wallet, events }); }

  cost(T) {
    const bought = this.world.ownedCount() - 1; // 시작 영토 제외, 지금까지 산 영토 수
    return Math.round(RULES.territoryBaseCost * Math.pow(RULES.territoryGrowth, bought) * (1 - discount('territoryDiscount', T.type)));
  }
  canUnlock(T) { return this.world.isAdjacentToOwned(T); }
  // 처음 들어가는 테마 구역인가
  isNewTheme(T) { return !this.world.territories.some(x => x.owned && x.type === T.type); }

  unlock(T) {
    if (!this.canUnlock(T)) return { ok: false, reason: '보유 영토와 맞닿아야 해금할 수 있어요' };
    const cost = this.cost(T);
    if (!this.wallet.spend(cost)) return { ok: false, reason: `골드가 부족해요 (${cost}G)` };
    const newTheme = this.isNewTheme(T);
    T.owned = true;
    this.events.emit('territory:unlocked', T);
    return { ok: true, cost, newTheme };
  }
}
