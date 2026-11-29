// 건물 배치 규칙 검사, 건설, 업그레이드, 철거.
// 배치 규칙은 건물 종류(kind)별 전략 함수로 분리해 새 종류를 쉽게 추가한다 (OCP).
import { buildCostOf, themeOfBuilding, UNLOCKED } from '../core/skills.js';

import { BUILDINGS, CARGO, THEMES, RESOURCES, extentOf, roleOf } from '../core/config.js';

const PLACEMENT_RULES = {
  producer(def, tile) {
    if (tile.resource !== def.resource) return `${RESOURCES[def.resource].name} 자원 칸에 지어야 해요`;
    return null;
  },
  processor(def, tile) {
    if (!tile.hasTrack) return '선로가 깔린 직선 칸에 지어야 해요';
    if (tile.isCrossing) return '교차로에는 지을 수 없어요';
    if (tile.isJunction) return '갈림길에는 지을 수 없어요';
    if (!tile.straightAxis) return '커브나 선로 끝에는 지을 수 없어요';
    return null;
  },
  // 대형 시설도 저장소처럼 선로·자원 없는 빈 땅
  facility(def, tile) { return PLACEMENT_RULES.depot(def, tile); },
  // 저장소: 모든 칸이 선로·자원 없는 빈 땅
  depot(def, tile) {
    if (tile.resource) return '자원 칸에는 지을 수 없어요';
    if (tile.hasTrack) return '선로가 없는 빈 땅에 지어야 해요';
    return null;
  },
};

const UNLOCK_NAME = { 'build:coke': '코크스 공정', 'build:rail': '레일 생산', 'build:alloy': '망간 합금', 'build:crack': '분해 증류', 'build:asphalt': '아스팔트 포장', 'build:rubber': '가황 고무', 'build:tire': '타이어', 'build:fert': '인산 비료', 'build:copper': '구리 제련', 'build:wire': '전선', 'build:insul': '애자', 'build:gen': '발전기', 'build:bulb': '전구', 'build:tele': '전신망', 'build:nickel': '니켈 제련', 'build:alu': '알루미늄', 'build:bearing': '베어링', 'build:motor': '모터', 'build:engine': '내연 기관', 'build:tool': '공작기계', 'build:tractor': '트랙터', 'build:terminal': '컨테이너 터미널', 'build:zinc': '아연 제련', 'build:tin': '주석 제련', 'build:galv': '아연 도금', 'build:container': '컨테이너', 'build:crane': '크레인', 'build:appliance': '가전제품' };

export class BuildService {
  constructor({ factory, registry, wallet, events, world, eras = null }) { Object.assign(this, { factory, registry, wallet, events, world, eras }); }

  // orient: 여러 칸 건물의 방향 ('i' | 'j')
  evaluate(type, tile, orient = 'i') {
    const def = BUILDINGS[type];
    const [ei, ej] = extentOf(def, orient);
    const tiles = tile ? this.world.area(tile, ei, ej) : [];
    const base = { ok: false, tile, tiles, cost: buildCostOf(type), axis: orient };
    if (!tile) return { ...base, reason: '' };
    if (!this.themeOpen(def)) return { ...base, reason: `${THEMES[def.theme].name} 구역을 열어야 지을 수 있어요` };
    if (!this.craftOpen(type)) return { ...base, reason: this.craftLockReason(type), locked: true };
    for (const t of tiles) {
      if (!t || !t.owned) return { ...base, reason: '잠긴 영토예요' };
      const waterOk = def.onWater && t.ground === 'water';
      if (!t.isLand && !waterOk) return { ...base, reason: '지을 수 없는 땅이에요' };
      if (t.building) return { ...base, reason: '이미 건물이 있어요' };
      const reason = PLACEMENT_RULES[def.kind](def, t);
      if (reason) return { ...base, reason };
    }
    if (def.era && (this.eras ? this.eras.current : 1) < def.era) return { ...base, reason: '아직 지을 수 없는 시대예요' };
    if (def.kind === 'facility' && this.registry.all().some(b => b.type === type)) return { ...base, reason: '이미 지었어요 — 정보 창에서 레벨을 올려요' };
    if (def.unlock && !this.unlockAll && !UNLOCKED.has(def.unlock)) return { ...base, reason: `연구가 필요해요 (K · ${UNLOCK_NAME[def.unlock] || ''})`, locked: true };
    if (def.port && !tiles.some(t => [0, 1, 2, 3].some(d => { const n = this.world.neighbor(t, d); return !n || n.ground === 'water'; }))) return { ...base, reason: '항구는 지도 가장자리(바다)나 물가에 닿아야 해요' };
    const facing = def.kind === 'producer' ? this.trackSide(tile) : null;
    const axis = def.kind === 'processor' ? tile.straightAxis : def.kind === 'depot' || def.kind === 'facility' ? orient : facing !== null ? (facing % 2 === 0 ? 'j' : 'i') : 'i';
    if (!this.wallet.canAfford(buildCostOf(type))) return { ...base, reason: `골드가 부족해요 (${buildCostOf(type)}G)`, placeable: true, axis, facing };
    const warn = def.kind === 'producer' && facing === null ? '지은 뒤 바로 옆으로 선로가 지나가게 하세요'
      : def.port ? '항구 정보 창에서 항로(갈 항구)를 정해요' : def.kind === 'facility' ? `${def.effect} — 정보 창에서 레벨을 올려요` : def.kind === 'depot' ? `${def.name}에 맞닿게 선로를 그리면 연결돼요` : null;
    return { ok: true, tile, tiles, cost: buildCostOf(type), axis, facing, warn };
  }

  // 테마 건물은 그 테마 구역을 하나라도 가지고 있어야 건설 가능
  themeOpen(def) { return !def.theme || this.world.territories.some(T => T.owned && T.type === def.theme); }
  available(type) { return this.themeOpen(BUILDINGS[type]); }
  // 「제작」 건물은 연구 「○○ 제작 공정」으로 열린다 (v5.1)
  craftOpen(type) {
    const def = BUILDINGS[type];
    return this.unlockAll || !!def.unlock || roleOf(def) !== 'craft' || UNLOCKED.has(`craft:${themeOfBuilding(type)}`);
  }
  craftLockReason(type) { return `연구 「${THEMES[themeOfBuilding(type)].name} 제작 공정」이 필요해요 (K)`; }

  // 생산 건물 바로 옆 선로의 방향 (직선 선로를 먼저, 없으면 아무 선로; 없으면 null)
  trackSide(tile) {
    const ds = [0, 1, 2, 3].filter(d => { const n = this.world.neighbor(tile, d); return n && n.hasTrack; });
    return ds.find(d => this.world.neighbor(tile, d).straightAxis) ?? ds[0] ?? null;
  }

  build(type, tile, orient = 'i') {
    const ev = this.evaluate(type, tile, orient);
    if (!ev.ok) return { ok: false, reason: ev.reason };
    this.wallet.spend(ev.cost);
    const b = this.registry.add(this.factory.create(type, ev.tiles));
    b.paid = ev.cost; b.axis = ev.axis; b.facing = ev.facing;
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
