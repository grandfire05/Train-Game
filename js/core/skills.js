// 기술(스킬트리) 데이터와 현재 보정값.
// - 방사형: 가운데에서 테마마다 가지 하나(9개)가 뻗어 나간다. 그 테마 구역을 열면 가지가 열린다 (숲은 처음부터).
// - 가지마다 31칸. 같은 모양의 틀(BRANCH_SHAPE)에 테마별 효과를 채운다.
//   갈라졌다 다시 합쳐지는 길이 있고, 이어진 앞 칸 중 하나만 배워도 다음 칸을 배울 수 있다 (둘 다 배울 수 있음).
// - 효과는 '그 테마에만'(건물·상품·마을·영토)과 '전체'가 섞여 있다.
// - 기술 포인트 = 마을 레벨업 1 + 목표 달성 1 + 새 테마 구역 첫 개척 2 (게임 상태에서 계산, 따로 저장 안 함)
// - 게임 규칙 쪽은 MODS(전체)와 themeMod(테마별)만 읽는다. 어떤 기술이 있는지는 모른다.
import { BUILDINGS, CARGO, THEMES } from './config.js';

export const SKILL_POINTS = { perCityLevel: 1, perGoal: 1, perNewTheme: 2 };

// 가운데에서 시계 방향 순서. 숲이 위, 나머지는 지도에서 둘러싼 순서대로
export const SKILL_BRANCH_ORDER = ['forest', 'highland', 'volcano', 'desert', 'oilfield', 'farm', 'coast', 'marsh', 'snow'];
const SHORT = { forest: '숲', coast: '바다', farm: '평원', highland: '고원', desert: '사막', snow: '설산', marsh: '습지', volcano: '화산', oilfield: '유전' };

// ── 효과 종류 ──
const pct = v => `${Math.round(v * 100)}%`;
const hours = v => v >= 1 ? `${v}시간` : `${Math.round(v * 60)}분`;
export const GLOBAL_EFFECTS = {
  trainSpeed: { tag: '열', text: v => `열차 속도 +${pct(v)}` },
  trainCars: { tag: '열', text: v => `모든 열차 화물칸 +${v}칸` },
  fleet: { tag: '열', text: v => `열차 보유 한도 +${v}대` },
  trainDiscount: { tag: '열', text: v => `열차 가격 −${pct(v)}` },
  produceRate: { tag: '생', text: v => `모든 자원 생산 속도 +${pct(v)}` },
  craftRate: { tag: '공', text: v => `모든 가공·제작 속도 +${pct(v)}` },
  stock: { tag: '창', text: v => `모든 건물 보관량 +${pct(v)}` },
  upgradeDiscount: { tag: '할', text: v => `모든 업그레이드 비용 −${pct(v)}` },
  sellPrice: { tag: '판', text: v => `모든 판매가 +${pct(v)}` },
  satRecover: { tag: '시', text: v => `시세 회복 속도 +${pct(v)}` },
  favorite: { tag: '★', text: v => `마을이 좋아하는 화물 배율 +${v}` },
  buildDiscount: { tag: '할', text: v => `모든 건설비 −${pct(v)}` },
  satDrop: { tag: '시', text: v => `몰아 팔 때 시세 하락 −${pct(v)}` },
  offlineHours: { tag: '방', text: v => `자리 비운 동안 수익 최대 +${hours(v)}` },
  depotCap: { tag: '창', text: v => `저장소 용량 +${pct(v)}` },
  territoryDiscount: { tag: '영', text: v => `모든 영토 해금 비용 −${pct(v)}` },
};
export const THEME_EFFECTS = {
  produceRate: { tag: '생', text: (v, t) => `${THEMES[t].name} 자원 생산 속도 +${pct(v)}` },
  craftRate: { tag: '공', text: (v, t) => `${THEMES[t].name} 가공·제작 속도 +${pct(v)}` },
  sellPrice: { tag: '판', text: (v, t) => `${THEMES[t].name} 상품 판매가 +${pct(v)} (어느 마을에서든)` },
  townPrice: { tag: '마', text: (v, t) => `${THEMES[t].name} 마을이 사는 값 +${pct(v)}` },
  stock: { tag: '창', text: (v, t) => `${THEMES[t].name} 건물 보관량 +${pct(v)}` },
  buildDiscount: { tag: '할', text: (v, t) => `${THEMES[t].name} 건물 건설비 −${pct(v)}` },
  upgradeDiscount: { tag: '할', text: (v, t) => `${THEMES[t].name} 건물 업그레이드 비용 −${pct(v)}` },
  territoryDiscount: { tag: '영', text: (v, t) => `${THEMES[t].name} 영토 해금 비용 −${pct(v)}` },
};
// 작은 칸 이름: 테마 효과는 '테마 + 명사', 전체 효과는 공통 명사
const THEME_NOUN = { produceRate: '채집', craftRate: '공방', sellPrice: '특산품', townPrice: '단골', stock: '창고', buildDiscount: '목수', upgradeDiscount: '정비소', territoryDiscount: '측량' };
const GLOBAL_NOUN = { trainSpeed: '열차 정비', stock: '보관 요령', sellPrice: '흥정', produceRate: '작업 요령', craftRate: '공정 개선', satRecover: '시장 소문', offlineHours: '야간 당번' };

// ── 가지 모양 (31칸) ──
// layer: 가운데에서 몇 번째 고리, lane: 가지 안 좌우 위치(−2.5~2.5), from: 이어진 앞 칸(하나만 배워도 됨)
// fx: [범위('t' = 이 가지 테마 / 'g' = 전체), 효과, 값]. kind가 key면 테마별 핵심 칸(KEYSTONES)이 채운다
const BRANCH_SHAPE = [
  { id: 'r', layer: 1, lane: 0, from: [], cost: 1, fx: [['t', 'produceRate', 0.1]] },
  { id: 'a', layer: 2, lane: -1, from: ['r'], cost: 1, fx: [['t', 'craftRate', 0.1]] },
  { id: 'b', layer: 2, lane: 1, from: ['r'], cost: 1, fx: [['t', 'sellPrice', 0.05]] },
  { id: 'a1', layer: 3, lane: -1.5, from: ['a'], cost: 1, fx: [['t', 'produceRate', 0.1]] },
  { id: 'a2', layer: 3, lane: -0.5, from: ['a'], cost: 1, fx: [['g', 'stock', 0.1]] },
  { id: 'b1', layer: 3, lane: 0.5, from: ['b'], cost: 1, fx: [['g', 'trainSpeed', 0.03]] },
  { id: 'b2', layer: 3, lane: 1.5, from: ['b'], cost: 1, fx: [['t', 'townPrice', 0.08]] },
  { id: 'k1', layer: 4, lane: 0, from: ['a2', 'b1'], cost: 2, kind: 'key' },
  { id: 'a3', layer: 4, lane: -2, from: ['a1'], cost: 1, fx: [['t', 'buildDiscount', 0.1]] },
  { id: 'b3', layer: 4, lane: 2, from: ['b2'], cost: 1, fx: [['g', 'sellPrice', 0.03]] },
  { id: 'c', layer: 5, lane: -1, from: ['k1', 'a3'], cost: 1, fx: [['t', 'craftRate', 0.1]] },
  { id: 'd', layer: 5, lane: 1, from: ['k1', 'b3'], cost: 1, fx: [['t', 'territoryDiscount', 0.1]] },
  { id: 'c1', layer: 6, lane: -1.5, from: ['c'], cost: 1, fx: [['t', 'stock', 0.25]] },
  { id: 'c2', layer: 6, lane: -0.5, from: ['c'], cost: 1, fx: [['g', 'produceRate', 0.03]] },
  { id: 'd1', layer: 6, lane: 0.5, from: ['d'], cost: 1, fx: [['g', 'satRecover', 0.15]] },
  { id: 'd2', layer: 6, lane: 1.5, from: ['d'], cost: 1, fx: [['t', 'sellPrice', 0.07]] },
  { id: 'k2', layer: 7, lane: 0, from: ['c2', 'd1'], cost: 2, kind: 'key' },
  { id: 'a5', layer: 7, lane: -2, from: ['c1'], cost: 1, fx: [['t', 'upgradeDiscount', 0.15]] },
  { id: 'b5', layer: 7, lane: 2, from: ['d2'], cost: 1, fx: [['g', 'offlineHours', 0.5]] },
  { id: 'e', layer: 8, lane: -1, from: ['k2', 'a5'], cost: 2, fx: [['t', 'produceRate', 0.15]] },
  { id: 'f', layer: 8, lane: 1, from: ['k2', 'b5'], cost: 2, fx: [['t', 'townPrice', 0.1]] },
  { id: 'e1', layer: 9, lane: -1.5, from: ['e'], cost: 2, fx: [['t', 'craftRate', 0.15]] },
  { id: 'e2', layer: 9, lane: -0.5, from: ['e'], cost: 2, fx: [['g', 'craftRate', 0.03]] },
  { id: 'f1', layer: 9, lane: 0.5, from: ['f'], cost: 2, fx: [['g', 'trainSpeed', 0.04]] },
  { id: 'f2', layer: 9, lane: 1.5, from: ['f'], cost: 2, fx: [['t', 'sellPrice', 0.08]] },
  { id: 'k3', layer: 10, lane: 0, from: ['e2', 'f1'], cost: 3, kind: 'key' },
  { id: 'a7', layer: 10, lane: -2, from: ['e1'], cost: 2, fx: [['t', 'stock', 0.25]] },
  { id: 'b7', layer: 10, lane: 2, from: ['f2'], cost: 2, fx: [['g', 'sellPrice', 0.04]] },
  { id: 'g', layer: 11, lane: -1, from: ['k3', 'a7'], cost: 2, fx: [['t', 'produceRate', 0.15], ['t', 'craftRate', 0.15]] },
  { id: 'h', layer: 11, lane: 1, from: ['k3', 'b7'], cost: 2, fx: [['t', 'sellPrice', 0.1]] },
  { id: 'cap', layer: 12, lane: 0, from: ['g', 'h'], cost: 4, kind: 'cap' },
];

// 테마별 핵심 칸 3개 + 끝 칸 1개 (이름, 효과)
const KEYSTONES = {
  forest: [['벌목 조합', [['t', 'produceRate', 0.2]]], ['제재 기술', [['g', 'buildDiscount', 0.08]]], ['숲의 철도', [['g', 'trainCars', 1]]],
    ['철도의 심장', [['g', 'trainSpeed', 0.1], ['g', 'sellPrice', 0.05]]]],
  coast: [['항구 확장', [['t', 'sellPrice', 0.15]]], ['조선술', [['g', 'trainSpeed', 0.06]]], ['원양 어업', [['t', 'produceRate', 0.3]]],
    ['바다의 무역로', [['g', 'sellPrice', 0.1], ['g', 'satDrop', 0.2]]]],
  farm: [['윤작', [['t', 'produceRate', 0.2]]], ['곡물 거래소', [['g', 'satRecover', 0.5]]], ['대농장', [['t', 'stock', 0.5], ['t', 'produceRate', 0.15]]],
    ['풍요의 들판', [['g', 'produceRate', 0.12]]]],
  highland: [['갱도 보강', [['t', 'produceRate', 0.2]]], ['제강 기술', [['g', 'upgradeDiscount', 0.1]]], ['기관차 설계', [['g', 'fleet', 2]]],
    ['철의 시대', [['g', 'craftRate', 0.12], ['g', 'trainSpeed', 0.05]]]],
  desert: [['오아시스 상단', [['t', 'townPrice', 0.2]]], ['유리 가마', [['t', 'craftRate', 0.25]]], ['사막 횡단 철도', [['g', 'trainSpeed', 0.06]]],
    ['황금 대상단', [['g', 'sellPrice', 0.12]]]],
  snow: [['방한 장비', [['t', 'produceRate', 0.2]]], ['냉동 보관', [['g', 'stock', 0.25]]], ['설상 열차', [['g', 'offlineHours', 2]]],
    ['얼지 않는 철로', [['g', 'offlineHours', 3], ['g', 'depotCap', 0.5]]]],
  marsh: [['제방 공사', [['t', 'territoryDiscount', 0.2]]], ['인쇄 조합', [['g', 'favorite', 0.1]]], ['운하', [['g', 'depotCap', 0.5]]],
    ['물의 도시', [['g', 'territoryDiscount', 0.15], ['g', 'favorite', 0.15]]]],
  volcano: [['지열 공방', [['t', 'craftRate', 0.25]]], ['발파 공법', [['g', 'territoryDiscount', 0.08]]], ['보석 세공', [['t', 'sellPrice', 0.2]]],
    ['화산의 불꽃', [['g', 'craftRate', 0.1], ['g', 'produceRate', 0.1]]]],
  oilfield: [['시추 기술', [['t', 'produceRate', 0.2]]], ['디젤 엔진', [['g', 'trainSpeed', 0.08]]], ['대량 구매', [['g', 'trainDiscount', 0.15]]],
    ['석유 왕국', [['g', 'trainCars', 1], ['g', 'fleet', 3]]]],
};
const ROMAN = ['', ' II', ' III', ' IV', ' V'];

function buildSkills() {
  const out = [];
  for (const theme of SKILL_BRANCH_ORDER) {
    const keys = KEYSTONES[theme], seen = {};
    let k = 0;
    for (const slot of BRANCH_SHAPE) {
      let name, fx, kind = slot.kind || 'minor';
      if (slot.kind) { [name, fx] = slot.kind === 'cap' ? keys[3] : keys[k++]; }
      else {
        fx = slot.fx;
        const [scope, key] = fx[0];
        const base = fx.length > 1 ? `${SHORT[theme]} 대공방` : scope === 't' ? `${SHORT[theme]} ${THEME_NOUN[key]}` : GLOBAL_NOUN[key];
        seen[base] = (seen[base] || 0) + 1;
        name = base + ROMAN[seen[base] - 1];
      }
      const effects = fx.map(([scope, key, value]) => ({ scope: scope === 't' ? theme : 'global', key, value }));
      out.push({ id: `${theme}.${slot.id}`, branch: theme, slot: slot.id, layer: slot.layer, lane: slot.lane, kind, cost: slot.cost,
        from: slot.from.map(f => `${theme}.${f}`), name, effects });
    }
  }
  return out;
}
export const SKILLS = buildSkills();
export const SKILL_BY_ID = Object.fromEntries(SKILLS.map(s => [s.id, s]));

export function effectText(e) {
  return e.scope === 'global' ? GLOBAL_EFFECTS[e.key].text(e.value) : THEME_EFFECTS[e.key].text(e.value, e.scope);
}
export function effectTag(e) { return (e.scope === 'global' ? GLOBAL_EFFECTS : THEME_EFFECTS)[e.key].tag; }

// ── 현재 보정값 ──
const MODS_ZERO = {
  trainSpeed: 0, trainCars: 0, fleet: 0, trainDiscount: 0,
  produceRate: 0, craftRate: 0, stock: 0, upgradeDiscount: 0,
  sellPrice: 0, satRecover: 0, favorite: 0, buildDiscount: 0, satDrop: 0,
  offlineHours: 0, depotCap: 0, territoryDiscount: 0,
};
// 전체 보정값 (게임 전체에서 하나). applySkills로만 바뀐다.
export const MODS = { ...MODS_ZERO };
const THEME_MODS = {}; // { 테마: { 효과: 값 } }
export function applySkills(ids) {
  Object.assign(MODS, MODS_ZERO);
  for (const k of Object.keys(THEME_MODS)) delete THEME_MODS[k];
  for (const id of ids) for (const e of SKILL_BY_ID[id]?.effects || []) {
    if (e.scope === 'global') MODS[e.key] += e.value;
    else { const m = THEME_MODS[e.scope] || (THEME_MODS[e.scope] = {}); m[e.key] = (m[e.key] || 0) + e.value; }
  }
}
export const themeMod = (theme, key) => (THEME_MODS[theme] && THEME_MODS[theme][key]) || 0;
// 할인은 최대 75%까지
export const discount = (key, theme) => Math.min(0.75, MODS[key] + (theme ? themeMod(theme, key) : 0));

// 건물·화물이 어느 테마 것인지 (테마 없는 기본 건물은 숲)
export const themeOfBuilding = type => BUILDINGS[type].theme || 'forest';
const CARGO_THEME = {};
for (const [type, d] of Object.entries(BUILDINGS)) if (d.output && CARGO[d.output] && !CARGO_THEME[d.output]) CARGO_THEME[d.output] = d.theme || 'forest';
export const themeOfCargo = k => CARGO_THEME[k] || 'forest';

// 할인이 반영된 건물 건설비 (철거 환불도 같은 값 → 기술은 되돌릴 수 없어 이득을 볼 수 없음)
export function buildCostOf(type) { return Math.round(BUILDINGS[type].cost * (1 - discount('buildDiscount', themeOfBuilding(type)))); }
