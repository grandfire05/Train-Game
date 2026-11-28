// 게임 데이터 정의. 새 화물·건물·마을·지형은 여기에 데이터만 추가하면 된다 (OCP).

export const TILE = { HW: 32, HH: 16 };

export const MAP = { TERRITORY_SIZE: 8, TERRITORIES: 3, SEED: 5 };

export const RULES = {
  startGold: 120,
  trackCost: 2,
  trainSpeed: 1,
  cars: 3,
  carCapacity: 5,
  curveSpeed: 0.6,
  citySpeed: 0.35,
  trainGap: 1.7,
  trainBaseCost: 50,
  trainCostGrowth: 1.8,
  upgradeCostFactor: 1.2,
  upgradeCostGrowth: 1.45,
  upgradeRateBonus: 0.3,
  stockBase: 20,
  stockPerLevel: 10,
  territoryBaseCost: 120,
  territoryCostGrowth: 3,
  saturationPerUnit: 0.01,
  saturationMin: 0.3,
  saturationRecoverPerSec: 0.02,
  cityLevelPriceBonus: 0.15,
  offlineCapSec: 4 * 3600,
  autosaveSec: 5,
  incomeWindowSec: 60,
};

// 레퍼런스(1927 철도 일러스트)처럼 채도를 낮춘 따뜻한 톤. 그림 색은 Pen이 한 번 더 톤 보정한다.
export const PALETTE = {
  ink: '#2E241D', cream: '#EADFC6', brass: '#B8955A', gold: '#D6B25E',
  wood: '#3B2E24', wood2: '#4A3B2E', sky: '#B8C6BF', water: '#7FA3AE',
  ballast: '#AE9878', sleeper: '#6A5443', rail: '#4A3E35', railShine: '#DED6C6',
  red: '#A65A45', bad: '#C8604E', good: '#5E8A4A', dirt: '#86705A', dirtDark: '#6B5646',
  locked: 'rgba(255,255,255,.85)',
};

// 그림 색 톤 보정: 채도를 낮추고 살짝 따뜻하게
export const TONE = { saturation: 0.72, warmth: 0.04 };

export const CARGO = {
  ore: { name: '광석', price: 1, color: '#8F8D93' },
  iron: { name: '철', price: 4, color: '#6A8297' },
  machine: { name: '기계', price: 20, color: '#A65A45' },
  wood: { name: '목재', price: 1, color: '#8A6648' },
  plank: { name: '판자', price: 4, color: '#D2B37E' },
  furniture: { name: '가구', price: 20, color: '#D6B25E' },
};

export const BUILDINGS = {
  mine: { name: '광산', kind: 'producer', cost: 15, rate: 0.5, output: 'ore', resource: 'ore',
    summary: '광석을 생산해요', placement: '광석 자원 칸에 짓고, 바로 옆으로 직선 선로를 지나가게 해요' },
  lumber: { name: '벌목장', kind: 'producer', cost: 15, rate: 0.5, output: 'wood', resource: 'wood',
    summary: '목재를 생산해요', placement: '목재 자원 칸에 짓고, 바로 옆으로 직선 선로를 지나가게 해요' },
  smelter: { name: '제련소', kind: 'processor', cost: 40, rate: 0.4, inputs: { ore: 2 }, output: 'iron',
    summary: '광석 2 → 철 1', placement: '직선 선로 칸 위에 지어요' },
  sawmill: { name: '제재소', kind: 'processor', cost: 40, rate: 0.4, inputs: { wood: 2 }, output: 'plank',
    summary: '목재 2 → 판자 1', placement: '직선 선로 칸 위에 지어요' },
  factory: { name: '공장', kind: 'processor', cost: 150, rate: 0.25, inputs: { iron: 2, plank: 1 }, output: 'machine',
    summary: '철 2 + 판자 1 → 기계 1', placement: '직선 선로 칸 위에 지어요' },
  workshop: { name: '가구공방', kind: 'processor', cost: 150, rate: 0.25, inputs: { plank: 2, iron: 1 }, output: 'furniture',
    summary: '판자 2 + 철 1 → 가구 1', placement: '직선 선로 칸 위에 지어요' },
  city: { name: '마을', kind: 'city', cost: 0, footprint: 2 },
};

export const BUILD_MENU = ['mine', 'lumber', 'smelter', 'sawmill', 'factory', 'workshop'];

export const CITY_PROFILES = [
  { name: '강변마을', demand: { machine: 2, iron: 1.3 } },
  { name: '호숫가마을', demand: { furniture: 2, plank: 1.3 } },
  { name: '들판마을', demand: { machine: 1.5, furniture: 1.5 } },
];

export const CITY_LEVELS = [40, 150, 450, 1200, 3000, 8000, 20000, 50000];

export const TERRAINS = {
  plains: { name: '평야', color: '#97A86E' },
  forest: { name: '숲', color: '#7F9461' },
  mountain: { name: '산악', color: '#B5AA92' },
  lake: { name: '호수', color: '#9AAA72' },
};

// [tj][ti]
export const TERRITORY_LAYOUT = [
  ['mountain', 'forest', 'mountain'],
  ['forest', 'plains', 'plains'],
  ['lake', 'mountain', 'forest'],
];

export const START_TERRITORY = { ti: 1, tj: 1 };

export const CARGO_MODES = { sell: '판매', store: '보관', take: '가져가기' };

export const GOALS = [
  { id: 'route', text: '마을과 이어진 선로를 까세요', hint: '선로 도구(2)로 마을에서 드래그해요. 지나온 칸으로 돌아오면 고리가 돼요' },
  { id: 'mine', text: '광석 자원 위에 광산을 지으세요', hint: '건설(3) → 광산 → 회색 돌 칸 클릭' },
  { id: 'connect', text: '광산 옆으로 직선 선로를 지나가게 하세요', hint: '광산 칸 바로 옆을 곧게 지나가도록 선로를 이어요' },
  { id: 'train', text: '노선에 열차를 배치하세요', hint: '열차 도구(4)로 선로 클릭' },
  { id: 'iron', text: '제련소를 거쳐 철을 파세요', hint: '광산을 지난 뒤의 직선 선로 위에 제련소를 지어요' },
  { id: 'demand', text: '마을이 좋아하는 화물(★)을 파세요', hint: '마을을 클릭하면 선호 화물이 보여요' },
  { id: 'territory', text: '새 영토를 해금하세요', hint: '지도 가장자리의 해금 버튼을 눌러요' },
  { id: 'advanced', text: '기계나 가구를 파세요', hint: '철과 판자를 함께 모아야 해요. 마을 창고로 노선끼리 주고받을 수 있어요' },
];

// 체험형 튜토리얼 단계 (데이터만 정의, 진행 판정은 TutorialService).
// tiles: 시작 영토 기준 [i, j] — MapGenerator의 시작 영토 배치와 맞춰 둔다.
export const TUTORIAL = {
  path: [[9, 10], [10, 10], [10, 9], [11, 9], [12, 9], [13, 9], [14, 9]],
  mine: [12, 8],
  smelter: [13, 9],
  bonus: 50,
  steps: [
    { id: 'welcome', title: '어서 오세요, 철도 감독님!', text: '마을에서 출발하는 철도를 놓아 돈을 벌어 봐요. 한 단계씩 따라오세요.', button: '시작하기' },
    { id: 'pickTrack', title: '선로 도구 고르기', text: '왼쪽의 [선로] 버튼을 눌러 주세요.', ui: 'tool:track', tools: ['track'] },
    { id: 'drawTrack', title: '선로 깔기', text: '마을에서 시작해 반짝이는 칸을 따라 끝까지 드래그하세요.', map: 'path', tools: ['track'] },
    { id: 'pickMine', title: '광산 고르기', text: '[건설]을 누르고 목록에서 [광산]을 고르세요.', ui: 'tool:build', tools: ['build'], builds: ['mine'] },
    { id: 'placeMine', title: '광산 짓기', text: '반짝이는 광석 칸에 광산을 지으세요. 바로 옆으로 선로가 지나가서 열차가 광석을 실을 수 있어요.', map: 'mine', tools: ['build'], builds: ['mine'] },
    { id: 'pickTrain', title: '열차 넣기', text: '[열차]를 누르고 방금 깐 선로를 클릭하세요.', ui: 'tool:train', tools: ['train'] },
    { id: 'watch', title: '첫 운행!', text: '열차가 광석을 싣고 마을로 돌아와 팔 때까지 지켜보세요. 오른쪽 위 속도를 3×로 올려도 돼요.', tools: ['select'] },
    { id: 'pickSmelter', title: '더 비싸게 팔기', text: '광석을 철로 바꾸면 4배 값이에요! [건설]에서 [제련소]를 고르세요.', ui: 'tool:build', tools: ['build'], builds: ['smelter'] },
    { id: 'placeSmelter', title: '제련소 짓기', text: '광산을 지난 다음 칸, 반짝이는 직선 선로 위에 제련소를 지으세요.', map: 'smelter', tools: ['build'], builds: ['smelter'] },
    { id: 'done', title: '완벽해요!', text: '이제 열차가 광석을 철로 바꿔 팔아요. 보너스 50G를 드릴게요. 이제부터는 자유롭게 확장해 보세요!', button: '자유롭게 플레이' },
  ],
};
