// 지형 정리: 골드를 내고 지나갈 수 없는 땅(숲·바위·물·용암…)을 평지로 만든다. 기술 「측량 공사」로 열린다.
// 지형은 시드로 다시 만들기 때문에 정리한 칸 좌표만 따로 저장한다.
import { GROUNDS } from '../core/config.js';
import { tileKey } from '../core/util.js';

export class TerrainService {
  constructor({ world, wallet, events, skills }) {
    Object.assign(this, { world, wallet, events, skills });
    this.cleared = new Set();
  }

  clearable(t) { return !!t && !t.isLand && !!GROUNDS[t.ground].clearCost; }
  cost(t) { return this.clearable(t) ? GROUNDS[t.ground].clearCost : 0; }
  check(t) {
    if (!t || !t.owned) return '잠긴 영토예요';
    if (!this.clearable(t)) return '정리할 지형이 아니에요';
    if (t.resource) return '자원이 있는 칸은 정리할 수 없어요';
    if (!this.skills.unlocked('clear')) return '기술 「측량 공사」를 배우면 정리할 수 있어요';
    if (!this.wallet.canAfford(this.cost(t))) return `골드가 부족해요 (${this.cost(t)}G)`;
    return null;
  }
  clear(t) {
    const reason = this.check(t);
    if (reason) return { ok: false, reason };
    const cost = this.cost(t), from = GROUNDS[t.ground].name;
    this.wallet.spend(cost);
    t.ground = 'land'; t.surface = 0;
    this.cleared.add(t.key);
    this.events.emit('terrain:cleared', t);
    return { ok: true, cost, from };
  }

  serialize() { return [...this.cleared].map(k => k.split(',').map(Number)); }
  restore(list) {
    for (const [i, j] of list || []) {
      const t = this.world.tileAt(i, j);
      if (t && !t.resource) { t.ground = 'land'; t.surface = 0; this.cleared.add(tileKey(i, j)); }
    }
  }
}
