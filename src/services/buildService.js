// 건물 배치 규칙 검사, 건설, 업그레이드, 철거.
// 배치 규칙은 건물 종류(kind)별 전략 함수로 분리해 새 종류를 쉽게 추가한다 (OCP).
import { BUILDINGS, CARGO } from '../core/config.js';

const PLACEMENT_RULES = {
  producer(def, tile) {
    if (tile.resource !== def.resource) return `${CARGO[def.resource].name} 자원 칸에 지어야 해요`;
    return null;
  },
  processor(def, tile) {
    if (!tile.hasTrack) return '선로가 깔린 직선 칸에 지어야 해요';
    if (tile.isCrossing) return '교차로에는 지을 수 없어요';
    if (tile.isJunction) return '갈림길에는 지을 수 없어요';
    if (!tile.straightAxis) return '커브나 선로 끝에는 지을 수 없어요';
    return null;
  },
};

export class BuildService {
  constructor({ factory, registry, wallet, events, world }) { Object.assign(this, { factory, registry, wallet, events, world }); }

  evaluate(type, tile) {
    const def = BUILDINGS[type];
    const base = { ok: false, tile, cost: def.cost };
    if (!tile) return { ...base, reason: '' };
    if (!tile.owned) return { ...base, reason: '잠긴 영토예요' };
    if (!tile.isLand) return { ...base, reason: '지을 수 없는 땅이에요' };
    if (tile.building) return { ...base, reason: '이미 건물이 있어요' };
    const reason = PLACEMENT_RULES[def.kind](def, tile);
    if (reason) return { ...base, reason };
    const facing = def.kind === 'producer' ? this.trackSide(tile) : null;
    const axis = def.kind === 'processor' ? tile.straightAxis : facing !== null ? (facing % 2 === 0 ? 'j' : 'i') : 'i';
    if (!this.wallet.canAfford(def.cost)) return { ...base, reason: `골드가 부족해요 (${def.cost}G)`, placeable: true, axis, facing };
    const warn = def.kind === 'producer' && facing === null ? '지은 뒤 바로 옆으로 직선 선로가 지나가게 하세요' : null;
    return { ok: true, tile, cost: def.cost, axis, facing, warn };
  }

  // 생산 건물 옆을 직선으로 지나가는 선로의 방향 (없으면 null)
  trackSide(tile) {
    for (let d = 0; d < 4; d++) { const n = this.world.neighbor(tile, d); if (n && this.world.sideNeighbors(n).includes(tile)) return d; }
    return null;
  }

  build(type, tile) {
    const ev = this.evaluate(type, tile);
    if (!ev.ok) return { ok: false, reason: ev.reason };
    this.wallet.spend(ev.cost);
    const b = this.registry.add(this.factory.create(type, [tile]));
    b.axis = ev.axis; b.facing = ev.facing;
    if (b.kind === 'producer') b.connected = ev.facing !== null;
    this.events.emit('building:built', b);
    return { ok: true, building: b, warn: ev.warn };
  }

  demolish(b) {
    if (!b.removable) return false;
    this.registry.remove(b);
    this.wallet.earn(b.refund);
    this.events.emit('building:removed', b);
    return true;
  }

  upgrade(b) {
    if (!b.upgradable || !this.wallet.spend(b.upgradeCost())) return false;
    b.level++;
    this.events.emit('building:upgraded', b);
    return true;
  }
}
