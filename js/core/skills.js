// 연구 (v5.1): 숫자 버프 트리 대신 "새로 할 수 있게 되는 것" 위주의 작은 연구 목록.
// - 연구 포인트 = 납품 프로젝트 완성 수 (SkillService가 게임 상태에서 계산, 따로 저장 안 함)
// - 분야 4개: 운송 · 생산 · 개척(지형 통과) · 제작(지역별 제작 건물)
// - unlock: 기능 해금 키 (UNLOCKED에 들어감). fx: 숫자 보정 (MODS)
// - req: 바로 앞 연구 (트리의 부모, v5.6). 부모를 연구해야 이름·설명이 보인다. theme: 그 지역을 연 뒤에만 배울 수 있음
import { RULES, BUILDINGS, CARGO, THEMES, GROUNDS } from './config.js';

export const SKILL_POINTS = { perProject: 1 };

export const RESEARCH_GROUPS = [
  { id: 'transport', name: '운송', icon: 'train' },
  { id: 'production', name: '생산', icon: 'factory' },
  { id: 'pioneer', name: '개척', icon: 'map' },
  { id: 'craft', name: '제작', icon: 'gear' },
  { id: 'steel', name: '강철', icon: 'factory', era: 2 },
  { id: 'chem', name: '화학', icon: 'flask', era: 3 },
  { id: 'elec', name: '전기', icon: 'bolt', era: 4 },
  { id: 'mach', name: '기계', icon: 'gear', era: 5 },
  { id: 'cont', name: '컨테이너', icon: 'container', era: 6 },
];

// 지형 통과: 방해 지형마다 따로 해금 (선로를 그 위로 깔 수 있게). 칸마다 추가 비용은 GROUNDS[g].pass.cost
const PASSAGES = [ // [지형, 비용, 설명, 앞 연구]
  ['dense', 1, '숲 사이로 길을 내 선로를 놓아요', 'x.company'],
  ['rock', 2, '바위산을 뚫어 터널로 지나가요', 'x.company'],
  ['dune', 1, '모래막이 울타리를 세워 선로를 지켜요', 'x.dense'],
  ['water', 2, '물 위에 철교를 놓아요', 'x.dense'],
  ['tar', 2, '나무 받침 위로 선로를 띄워요', 'x.rock'],
  ['lava', 3, '내열 교량으로 용암 위를 건너요', 'x.rock'],
];
// 제작 공정: 지역마다 제작 건물 2종 해금
const CRAFT_THEMES = [['forest', null], ['farm', 'c.forest'], ['coast', 'c.forest'], ['highland', 'c.forest'], ['desert', 'c.highland'], ['snow', 'c.highland']];

function buildResearch() {
  const out = [
    { id: 't.bigcar', group: 'transport', name: '큰 화물칸', cost: 1, fx: { wagonCap: 3 }, text: '모든 화물칸 +3개 (8 → 11)' },
    { id: 't.long', group: 'transport', name: '장대 열차', cost: 2, req: ['t.bigcar'], fx: { trainLength: 10 }, text: '열차 1대 최대 20칸 → 30칸' },
    { id: 't.express', group: 'transport', name: '급행 기관차', cost: 2, req: ['t.bigcar'], fx: { trainSpeed: 0.25 }, text: '모든 열차 속도 +25%' },
    { id: 'p.upgrade', group: 'production', name: '정비 공장', cost: 1, unlock: 'upgrade', text: '건물 업그레이드 (속도·보관량 ↑)' },
    { id: 'p.depot', group: 'production', name: '대형 창고', cost: 1, req: ['p.upgrade'], fx: { depotCap: 1 }, text: '저장소 용량 2배' },
    { id: 'p.shift', group: 'production', name: '2교대', cost: 2, req: ['p.upgrade'], fx: { produceRate: 0.25, craftRate: 0.25 }, text: '생산·가공·제작 속도 +25%' },
    { id: 'x.company', group: 'pioneer', name: '철도 회사', cost: 1, fx: { fleet: 2 }, text: '화물칸 전체 한도 +8' },
  ];
  // v6.6 강철 시대 (강철 시대가 되어야 보임)
  out.push(
    { id: 's.coke', group: 'steel', era: 2, name: '코크스 공정', cost: 2, unlock: 'build:coke', text: '코크스로(석탄 → 코크스 + 콜타르) · 고로(광석 + 코크스 → 선철 + 슬래그). 부산물을 치우지 않으면 멈춰요' },
    { id: 's.converter', group: 'steel', era: 2, name: '전로 제강', cost: 2, req: ['s.coke'], unlock: 'recipe:converter', text: '제강소 새 레시피: 선철 1 → 강철 (1.6배 빠름)' },
    { id: 's.slag', group: 'steel', era: 2, name: '슬래그 시멘트', cost: 1, req: ['s.coke'], unlock: 'recipe:slag', text: '시멘트공장 새 레시피: 슬래그 2 + 석회석 1 → 시멘트 (부산물 재활용)' },
    { id: 's.alloy', group: 'steel', era: 2, name: '망간 합금', cost: 2, req: ['s.converter'], unlock: 'build:alloy', text: '합금 제강소(강철 2 + 망간 → 망간강) · 레일 공장 새 레시피 「망간 레일」(강철 + 망간, 강철이 반만 들고 1.3배 빠름)' },
    { id: 's.rail', group: 'steel', era: 2, name: '레일 생산', cost: 2, req: ['s.converter'], unlock: 'build:rail', text: '레일 공장(강철 → 레일) · 침목 공장(콜타르 + 목재 → 침목)' },
    // v7.3 화학 시대
    { id: 'h.crack', group: 'chem', era: 3, name: '분해 증류', cost: 2, unlock: 'build:crack', text: '분해 증류탑: 석유 3 → 나프타 + 콜타르 + 천연가스. 부산물 둘을 다 치워야 돌아가요' },
    { id: 'h.asphalt', group: 'chem', era: 3, name: '아스팔트 포장', cost: 2, req: ['h.crack'], unlock: 'build:asphalt', text: '아스팔트 공장(콜타르 2 + 모래 → 아스팔트) · 포장재 공장(아스팔트 2 + 시멘트 → 포장재). 쌓이던 콜타르가 돈이 돼요' },
    { id: 'h.naphtha', group: 'chem', era: 3, name: '나프타 플라스틱', cost: 1, req: ['h.crack'], unlock: 'recipe:naphtha', text: '화학공장 새 레시피: 나프타 1 → 플라스틱 (1.5배 빠름)' },
    { id: 'h.catalytic', group: 'chem', era: 3, name: '접촉 분해', cost: 2, req: ['h.crack'], unlock: 'recipe:catalytic', text: '분해 증류탑 새 레시피: 석유 2 + 황산 1 → 나프타 + 콜타르 (가스 없음, 1.5배 빠름)' },
    { id: 'h.rubber', group: 'chem', era: 3, name: '가황 고무', cost: 2, unlock: 'build:rubber', text: '고무 공장: 라텍스 2 + 황산 1 → 고무' },
    { id: 'h.tire', group: 'chem', era: 3, name: '타이어', cost: 2, req: ['h.rubber'], unlock: 'build:tire', text: '타이어 공장: 고무 2 + 강철 1 → 타이어 (화학 시대 대표 완제품)' },
    { id: 'h.synrubber', group: 'chem', era: 3, name: '합성 고무', cost: 2, req: ['h.rubber', 'h.crack'], unlock: 'recipe:synrubber', text: '고무 공장 새 레시피: 나프타 1 + 천연가스 1 → 고무. 고무나무 없이도, 증류탑 부산물 가스로' },
    { id: 'h.fert', group: 'chem', era: 3, name: '인산 비료', cost: 2, unlock: 'build:fert', text: '비료 공장: 인광석 2 + 황산 1 → 비료' },
    { id: 'h.thomas', group: 'chem', era: 3, name: '토마스 비료', cost: 1, req: ['h.fert', 's.coke'], unlock: 'recipe:thomas', text: '비료 공장 새 레시피: 슬래그 2 + 인광석 1 → 비료. 강철 시대 고로 부산물을 비료로' },
    // v7.4 전기 시대
    { id: 'e.copper', group: 'elec', era: 4, name: '구리 제련', cost: 2, unlock: 'build:copper', text: '구리 제련소: 구리광석 3 + 코크스 → 구리 + 황산(부산물). 황산은 고무·비료 공장으로' },
    { id: 'e.electro', group: 'elec', era: 4, name: '전해 정련', cost: 2, req: ['e.copper'], unlock: 'recipe:electro', text: '구리 제련소 새 레시피: 구리광석 2 + 황산 1 → 구리 (부산물 없음, 1.4배 빠름). 쌓이던 황산을 다시 넣는 고리' },
    { id: 'e.wire', group: 'elec', era: 4, name: '전선', cost: 2, req: ['e.copper'], unlock: 'build:wire', text: '전선 공장: 구리 2 + 고무 1 → 전선' },
    { id: 'e.enamel', group: 'elec', era: 4, name: '에나멜선', cost: 1, req: ['e.wire', 'h.naphtha'], unlock: 'recipe:enamel', text: '전선 공장 새 레시피: 구리 2 + 나프타 1 → 전선 (1.3배 빠름, 고무 없이)' },
    { id: 'e.gen', group: 'elec', era: 4, name: '발전기', cost: 3, req: ['e.wire'], unlock: 'build:gen', text: '발전기 공장: 강철 2 + 전선 2 → 발전기 (전기 시대 대표 완제품)' },
    { id: 'e.alloygen', group: 'elec', era: 4, name: '망간강 발전기', cost: 1, req: ['e.gen', 's.alloy'], unlock: 'recipe:alloygen', text: '발전기 공장 새 레시피: 망간강 1 + 전선 2 → 발전기 (1.3배 빠름)' },
    { id: 'e.electrify', group: 'elec', era: 4, name: '전철화', cost: 3, req: ['e.gen'], fx: { trainSpeed: 0.3 }, text: '선로에 전기를 걸어요: 모든 열차 속도 +30%' },
    { id: 'e.insul', group: 'elec', era: 4, name: '애자', cost: 1, unlock: 'build:insul', text: '애자 공장: 점토 2 + 석영 1 → 애자 (전선을 받치는 사기 절연체)' },
    { id: 'e.bulb', group: 'elec', era: 4, name: '전구', cost: 2, req: ['e.insul'], unlock: 'build:bulb', text: '전구 공장: 유리 1 + 전선 1 → 전구' },
    { id: 'e.telegraph', group: 'elec', era: 4, name: '전신망', cost: 2, req: ['e.insul'], unlock: 'build:tele', text: '전신 자재 공장: 참나무 1 + 애자 2 + 전선 1 → 전신 자재. 광산 대륙 참나무를 배로' },
    // v7.5 기계 시대
    { id: 'm.nickel', group: 'mach', era: 5, name: '니켈 제련', cost: 2, unlock: 'build:nickel', text: '니켈 제련소: 니켈광석 3 + 코크스 → 니켈 + 슬래그(부산물)' },
    { id: 'm.bearing', group: 'mach', era: 5, name: '베어링', cost: 2, req: ['m.nickel'], unlock: 'build:bearing', text: '베어링 공장: 니켈 1 + 강철 1 → 베어링. 기계 시대 거의 모든 부품의 재료' },
    { id: 'm.motor', group: 'mach', era: 5, name: '모터', cost: 2, req: ['m.bearing'], unlock: 'build:motor', text: '모터 공장: 전선 2 + 강철 1 + 베어링 1 → 모터 (전기 시대 전선이 필요)' },
    { id: 'm.tool', group: 'mach', era: 5, name: '공작기계', cost: 3, req: ['m.motor'], unlock: 'build:tool', text: '공작기계 공장: 모터 + 니켈 + 강철 2 → 공작기계' },
    { id: 'm.bigwagon', group: 'mach', era: 5, name: '대형 화물칸', cost: 3, req: ['m.tool'], fx: { wagonCap: 4 }, text: '공작기계로 큰 화물칸을 찍어 내요: 모든 화물칸 +4개' },
    { id: 'm.engine', group: 'mach', era: 5, name: '내연 기관', cost: 3, req: ['m.bearing'], unlock: 'build:engine', text: '엔진 공장: 망간강 1 + 베어링 2 + 연료 1 → 엔진' },
    { id: 'm.tractor', group: 'mach', era: 5, name: '트랙터', cost: 2, req: ['m.engine'], unlock: 'build:tractor', text: '트랙터 공장: 엔진 + 타이어 2 + 강철 → 트랙터 (기계 시대 대표 완제품)' },
    { id: 'm.diesel', group: 'mach', era: 5, name: '디젤 기관차', cost: 3, req: ['m.engine'], fx: { trainSpeed: 0.2, trainLength: 10 }, text: '직접 만든 엔진으로 기관차를 바꿔요: 열차 속도 +20% · 열차 1대 최대 화물칸 +10' },
    { id: 'm.alu', group: 'mach', era: 5, name: '알루미늄', cost: 2, unlock: 'build:alu', text: '알루미늄 공장: 보크사이트 2 + 황산 1 → 알루미늄' },
    { id: 'm.hall', group: 'mach', era: 5, name: '홀 전해', cost: 2, req: ['m.alu'], unlock: 'recipe:hall', text: '알루미늄 공장 새 레시피: 보크사이트 2 + 석탄 1 → 알루미늄 (황산 없이, 1.5배 빠름)' },
    { id: 'm.almotor', group: 'mach', era: 5, name: '알루미늄 모터', cost: 1, req: ['m.alu'], unlock: 'recipe:almotor', text: '모터 공장 새 레시피: 전선 2 + 알루미늄 + 베어링 → 모터 (강철 없이, 1.3배 빠름)' },
    { id: 'm.alengine', group: 'mach', era: 5, name: '알루미늄 엔진', cost: 2, req: ['m.alu', 'm.engine'], unlock: 'recipe:alengine', text: '엔진 공장 새 레시피: 알루미늄 2 + 베어링 2 → 엔진 (망간강·연료 없이, 1.3배 빠름)' },
    // v7.6 컨테이너 시대: 정차 시간을 줄이는 물류 연구가 핵심
    { id: 'k.zinc', group: 'cont', era: 6, name: '아연 제련', cost: 2, unlock: 'build:zinc', text: '아연 제련소: 아연광석 3 + 코크스 → 아연 + 황산(부산물)' },
    { id: 'k.galv', group: 'cont', era: 6, name: '아연 도금', cost: 2, req: ['k.zinc'], unlock: 'build:galv', text: '도금 공장: 강철 + 아연 → 아연도금강판 (녹슬지 않는 철판)' },
    { id: 'k.container', group: 'cont', era: 6, name: '컨테이너', cost: 3, req: ['k.galv'], unlock: 'build:container', text: '컨테이너 공장: 아연도금강판 2 + 판자 → 컨테이너' },
    { id: 'k.boxing', group: 'cont', era: 6, name: '컨테이너화', cost: 3, req: ['k.container'], fx: { dwellCut: 0.6 }, text: '모든 화물을 규격 상자에: 모든 역에서 싣고 내리는 시간 −60%' },
    { id: 'k.terminal', group: 'cont', era: 6, name: '컨테이너 터미널', cost: 3, req: ['k.container'], unlock: 'build:terminal', text: '새 거점 「컨테이너 터미널」(용량 300): 여기서는 아무리 많이 싣고 내려도 기본 정차만 하고 바로 출발' },
    { id: 'k.alucontainer', group: 'cont', era: 6, name: '알루미늄 컨테이너', cost: 1, req: ['k.container'], unlock: 'recipe:alucontainer', text: '컨테이너 공장 새 레시피: 알루미늄 2 + 판자 → 컨테이너 (1.3배 빠름)' },
    { id: 'k.appliance', group: 'cont', era: 6, name: '가전제품', cost: 2, req: ['k.galv', 'm.massprod'], unlock: 'build:appliance', text: '대량 생산 방식으로 가전 공장: 아연도금강판 + 모터 + 전선 → 가전제품 (컨테이너 시대 수출품)' },
    { id: 'k.crane', group: 'cont', era: 6, name: '크레인', cost: 3, req: ['k.terminal'], unlock: 'build:crane', text: '크레인 공장: 교량자재 + 모터 2 + 전선 2 → 크레인' },
    { id: 'k.portcrane', group: 'cont', era: 6, name: '항만 크레인', cost: 3, req: ['k.crane'], fx: { shipCap: 90 }, text: '항구에 갠트리 크레인: 배 한 척에 싣는 양 60 → 150' },
    { id: 'k.tin', group: 'cont', era: 6, name: '주석 제련', cost: 2, unlock: 'build:tin', text: '주석 제련소: 주석광석 3 + 석탄 → 주석' },
    { id: 'k.tincan', group: 'cont', era: 6, name: '양철 통조림', cost: 1, req: ['k.tin'], unlock: 'recipe:tincan', text: '통조림공장 새 레시피: 훈제 생선 2 + 주석 → 통조림 (소금 없이, 1.5배 빠름) — 첫 대륙 공장도 빨라져요' },
    { id: 'k.solder', group: 'cont', era: 6, name: '주석 납땜', cost: 2, req: ['k.tin'], unlock: 'recipe:solder', text: '가전 공장 새 레시피: 알루미늄 + 모터 + 주석 → 가전제품 (전선·강판 없이, 1.3배 빠름)' },
  );
  // v7.7 갈림길 연구: req 2개 = 둘 다 마쳐야, any = 둘 중 하나만 마쳐도
  out.push(
    { id: 'p.logistics', group: 'production', name: '물류 창고', cost: 2, req: ['p.depot', 't.bigcar'], fx: { depotCap: 0.5, wagonCap: 1 }, text: '대형 창고와 큰 화물칸을 합쳐: 저장소 용량 +50% · 모든 화물칸 +1' },
    { id: 't.steam2', group: 'transport', name: '과열 증기', cost: 2, any: ['t.express', 'p.shift'], fx: { trainSpeed: 0.1 }, text: '급행 기관차나 2교대 중 하나만 마쳐도 열려요: 열차 속도 +10%' },
    { id: 'x.survey', group: 'pioneer', name: '철도 측량국', cost: 2, req: ['x.rock', 'x.water'], fx: { fleet: 1 }, text: '터널과 철교를 모두 익히면: 화물칸 전체 한도 +4' },
    { id: 'c.guild', group: 'craft', name: '장인 조합', cost: 2, any: ['c.forest', 'c.farm', 'c.coast', 'c.highland', 'c.desert', 'c.snow'], fx: { craftRate: 0.15 }, text: '제작 공정을 하나라도 마치면 열려요: 제작 속도 +15%' },
    { id: 's.truss', group: 'steel', era: 2, name: '강철 트러스', cost: 2, req: ['s.converter', 'x.water'], fx: { buildDiscount: 0.1 }, text: '전로 강철과 철교 기술로 가볍고 튼튼한 골조: 건설 비용 −10%' },
    { id: 'h.petro', group: 'chem', era: 3, name: '석유화학 단지', cost: 3, req: ['h.asphalt', 'h.naphtha'], fx: { produceRate: 0.1, craftRate: 0.1 }, text: '아스팔트와 나프타 공정을 한데 묶어: 생산·가공·제작 속도 +10%' },
    { id: 'e.grid', group: 'elec', era: 4, name: '전력망', cost: 3, req: ['e.gen', 'e.telegraph'], fx: { produceRate: 0.15 }, text: '발전기와 전신망으로 공장에 전기를: 생산·가공 속도 +15%' },
    { id: 'm.massprod', group: 'mach', era: 5, name: '대량 생산', cost: 3, any: ['m.tool', 'm.tractor'], fx: { craftRate: 0.2 }, text: '공작기계나 트랙터 중 하나만 마쳐도 열려요: 제작 속도 +20%' },
    { id: 'k.intermodal', group: 'cont', era: 6, name: '복합 운송', cost: 3, req: ['k.boxing', 'k.portcrane'], fx: { dwellCut: 0.2, shipCap: 30 }, text: '열차와 배가 같은 컨테이너를 그대로 주고받아요: 정차 시간 −20% 더 · 배 +30' },
  );
  for (const [g, cost, text, req] of PASSAGES) {
    const p = GROUNDS[g].pass;
    out.push({ id: `x.${g}`, group: 'pioneer', name: p.name, cost, req: [req], unlock: `pass:${g}`, ground: g, text: `${text} · ${GROUNDS[g].name} 칸마다 +${p.cost}G` });
  }
  for (const [th, req] of CRAFT_THEMES) {
    const names = Object.entries(BUILDINGS).filter(([, d]) => d.kind === 'processor' && (d.theme || 'forest') === th && roleIsCraft(d)).map(([, d]) => d.name);
    out.push({ id: `c.${th}`, group: 'craft', name: `${THEMES[th].name} 제작 공정`, cost: 2, req: req ? [req] : [], unlock: `craft:${th}`, theme: th, text: `제작 건물: ${names.join(' · ')}` });
  }
  return out;
}
// 제작 건물 = 완제품을 만드는 가공 건물
function roleIsCraft(d) { return !!d.output && CARGO[d.output] && CARGO[d.output].tier === 'product'; }

export const SKILLS = buildResearch();
export const SKILL_BY_ID = Object.fromEntries(SKILLS.map(s => [s.id, s]));
export function skillLines(s) { return [s.text]; }

// ── 현재 보정값 · 해금 ──
const MODS_ZERO = {
  trainSpeed: 0, wagonCap: 0, trainLength: 0, fleet: 0, fleetPct: 0, trainDiscount: 0,
  produceRate: 0, craftRate: 0, stock: 0, upgradeDiscount: 0,
  sellPrice: 0, satRecover: 0, favorite: 0, buildDiscount: 0, satDrop: 0, depotCap: 0, territoryDiscount: 0,
  dwellCut: 0, shipCap: 0,
};
export const DWELL_CUT_MAX = 0.9;
// v6.9 DIP: 연구 효과(MODS)·해금(UNLOCKED)은 한 판의 상태. 만드는 건 컴포지션 루트(createGame → bindResearch)이고,
// 다른 모듈은 이 이름으로 읽기만 한다 (ES 모듈 live binding — 다시 묶으면 모두 새 상태를 봄: 테스트·여러 세이브)
export class ResearchState { constructor() { this.mods = { ...MODS_ZERO }; this.unlocked = new Set(); } }
export let MODS = { ...MODS_ZERO };
export let UNLOCKED = new Set(); // 'upgrade' · 'pass:water' · 'craft:forest' · 'build:coke' …
export function bindResearch(state) { MODS = state.mods; UNLOCKED = state.unlocked; }
// 연구의 앞 칸들: 둘 다 필요(req) + 하나면 됨(any)
export const prereqs = s => [...(s.req || []), ...(s.any || [])];
// v7.9 연구 말고 다른 곳(대형 시설)에서 오는 효과: main.js가 묶음 → applySkills가 함께 더함
let extraFx = () => [];
export function bindExtraFx(fn) { extraFx = fn; }
export function applySkills(ids) {
  Object.assign(MODS, MODS_ZERO); UNLOCKED.clear();
  for (const fx of extraFx()) for (const [k, v] of Object.entries(fx)) MODS[k] += v;
  for (const id of ids) {
    const s = SKILL_BY_ID[id]; if (!s) continue;
    if (s.unlock) UNLOCKED.add(s.unlock);
    for (const [k, v] of Object.entries(s.fx || {})) MODS[k] += v;
  }
}
export const discount = key => Math.min(0.75, MODS[key] || 0);

// 건물·화물이 어느 테마 것인지 (테마 없는 기본 건물은 숲)
export const themeOfBuilding = type => BUILDINGS[type].theme || 'forest';
// v7.8 같은 건물을 또 지을수록 값이 오름 (RULES.buildCostGrowth): 이미 가진 수 n → × (1 + g·n)
let countOwned = () => 0;
export function bindBuildCount(fn) { countOwned = fn; }
export function buildCostOf(type) { return Math.round(BUILDINGS[type].cost * (1 + RULES.buildCostGrowth * countOwned(type)) * (1 - discount('buildDiscount'))); }
