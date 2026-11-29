// 납품 프로젝트 (공장 게임의 마일스톤). 마을마다 차례로 하나씩, 필요한 화물을 실어다 주면 완성된다.
//  · 마을에 판 화물은 골드도 받고, 지금 프로젝트에 필요한 만큼 납품량으로도 센다 (둘 다)
//  · 완성하면 마을 레벨 +1 · 연구 포인트 +1
// 내용은 마을 테마·★선호·단계 번호로 정해지는 순수 함수 → 저장에는 단계별 납품량만 남긴다.
import { BUILDINGS, CARGO, roleOf } from './config.js';
import { themeOfBuilding } from './skills.js';

export const PROJECT_NAMES = ['작은 역 정비', '화물 창고 증축', '공방 거리 조성', '역사 증축', '시계탑 건립', '중앙 광장', '대역사 개축'];
// v7.8 밸런스: 대륙마다 요구량 배율(scale) · 단계마다 늘어나는 비율(growth) — tools/pacing.mjs로 시대 길이를 맞춤
export const PROJECT_RULES = { craftUnlockLevel: 2, pointsPerProject: 1, scale: { 1: 785, 2: 120, 3: 120, 4: 120, 5: 120, 6: 120 }, growth: 1.35 };
const sc = c => PROJECT_RULES.scale[c] || 1;
// 단계마다 부드럽게 커지는 배율: 1단계 1 → RAMP단계에 대륙 배율(scale) → 그 뒤로는 growth씩
const RAMP = 5;
const mult = (c, n) => n < RAMP ? Math.pow(sc(c), Math.max(0, n - 1) / (RAMP - 1)) : sc(c) * Math.pow(PROJECT_RULES.growth, n - RAMP);

// 테마별 화물: 자원(원자재) · 가공품 · 제작품 각 2종
const THEME_GOODS = {};
for (const [type, d] of Object.entries(BUILDINGS)) {
  if (!d.output || !CARGO[d.output] || d.era) continue; // v7.8 시대 건물(테마 없음)은 테마 프로젝트에서 뺌 — 숲 마을이 아연광석을 달라던 버그
  const th = themeOfBuilding(type), role = roleOf(d);
  const g = THEME_GOODS[th] = THEME_GOODS[th] || { produce: [], process: [], craft: [] };
  if (g[role] && !g[role].includes(d.output)) g[role].push(d.output);
}
export const themeGoods = theme => THEME_GOODS[theme] || THEME_GOODS.forest;

const round5 = n => Math.max(5, Math.round(n / 5) * 5);

// n번째(0부터) 프로젝트: { name, need: { 화물: 개수 } }
// seed: 같은 테마 마을끼리 순서를 바꿔 조금씩 다르게
// v6.6 시대 대륙의 마을은 그 시대 화물을 요구 (광산 대륙 = 강철 시대)
const ERA_PROJECTS = {
  2: [{ coke: 20, limestone: 30 }, { pigiron: 20, coke: 20 }, { steel: 30, slag: 20 }, { rail: 10, steel: 30 }, { sleeper: 15, rail: 15 }, { alloy: 15, rail: 20, sleeper: 20 }],
  // v7.3 유전 대륙 = 화학 시대
  // v7.6 항만 대륙 = 컨테이너 시대
  6: [{ zinc: 20, zincore: 30 }, { galvanized: 20, tin: 15 }, { container: 8, galvanized: 25 }, { appliance: 10, container: 10 }, { crane: 5, appliance: 15 }, { crane: 12, container: 25, appliance: 25 }],
  // v7.5 공업 대륙 = 기계 시대
  5: [{ nickel: 20, nickelore: 30 }, { bearing: 20, aluminium: 20 }, { motor: 12, bearing: 25 }, { engine: 8, motor: 15 }, { machinetool: 8, engine: 10 }, { tractor: 15, machinetool: 15, bearing: 40 }],
  // v7.4 수력 대륙 = 전기 시대
  4: [{ copper: 20, copperore: 30 }, { wire: 20, insulator: 20 }, { bulb: 10, wire: 25 }, { generator: 8, copper: 30 }, { telekit: 10, bulb: 20 }, { generator: 20, telekit: 20, wire: 40 }],
  3: [{ naphtha: 20, oil: 30 }, { asphalt: 20, rubber: 15 }, { fertilizer: 25, naphtha: 20 }, { tire: 10, rubber: 20 }, { paving: 12, asphalt: 20 }, { tire: 20, paving: 20, fertilizer: 30 }],
};
export function projectSpec(theme, favorites, n, seed = 0, continent = 1) {
  const ep = ERA_PROJECTS[continent];
  if (ep) {
    const base = ep[Math.min(n, ep.length - 1)], s = mult(continent, n), need = {};
    for (const [k, v] of Object.entries(base)) need[k] = round5(v * s);
    const name = PROJECT_NAMES[n] || `${PROJECT_NAMES[PROJECT_NAMES.length - 1]} ${n - PROJECT_NAMES.length + 2}단계`;
    return { n, name, need };
  }
  const g = themeGoods(theme), sw = a => (seed % 2 ? [...a].reverse() : a);
  const [r1, r2 = r1] = sw(g.produce), [p1, p2 = p1] = sw(g.process), [c1, c2 = c1] = sw(g.craft);
  // v7.8 선호 화물은 그 마을 테마나 숲(처음부터 열림)에서 만들 수 있는 것만 — 다른 지역 화물을 달라고 해서 막히지 않게
  const local = new Set([...Object.values(themeGoods(theme)).flat(), ...Object.values(themeGoods('forest')).flat()]);
  const fav = favorites.filter(k => CARGO[k] && local.has(k));
  const f1 = fav[0] || c1, f2 = fav[1] || fav[0] || c2;
  let need;
  const m = mult(continent, n), R = v => round5(v * m);
  if (n === 0) need = { [r1]: 30, [r2]: 30 };
  else if (n === 1) need = { [p1]: 20, [p2]: 20 };
  else if (n === 2) need = { [c1]: R(10), [r1]: R(60) };
  else if (n === 3) need = { [c2]: R(10), [p1]: R(40), [f1]: R(10) };
  else {
    const s = m;
    need = {};
    for (const [k, v] of [[c1, 12], [c2, 12], [f1, 15], [f2, 15]]) need[k] = (need[k] || 0) + round5(v * s);
  }
  const name = PROJECT_NAMES[n] || `${PROJECT_NAMES[PROJECT_NAMES.length - 1]} ${n - PROJECT_NAMES.length + 2}단계`;
  return { n, name, need };
}

// 완성 보상 설명 (UI용)
export function projectRewards(theme, n) {
  const out = ['마을 Lv +1', `연구 포인트 +${PROJECT_RULES.pointsPerProject}`, '개척권 +1'];
  return out;
}
