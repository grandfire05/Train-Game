// 영토 해금 비용과 해금.
// 비용 = 기본 × 거리배율^(시작 영토에서 떨어진 거리 − 1) × (1 + 보유배율 × (보유 영토 − 1))
// 거리는 가로·세로·대각선 중 큰 값(체비셰프 거리)이라, 바깥 테마 구역일수록 비싸다.
import { RULES, START_TERRITORY } from '../core/config.js';
import { discount } from '../core/skills.js';

export class TerritoryService {
  constructor({ world, wallet, events }) { Object.assign(this, { world, wallet, events }); }

  ring(T) { return Math.max(Math.abs(T.ti - START_TERRITORY.ti), Math.abs(T.tj - START_TERRITORY.tj)); }
  cost(T) {
    const r = Math.max(1, this.ring(T)), owned = this.world.ownedCount();
    return Math.round(RULES.territoryBaseCost * Math.pow(RULES.territoryRingGrowth, r - 1) * (1 + RULES.territoryOwnedFactor * (owned - 1)) * (1 - discount('territoryDiscount', T.type)));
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
