// 게임 데이터 정의. 새 화물·건물·마을·지형은 여기에 데이터만 추가하면 된다 (OCP).

export const TILE = { HW: 32, HH: 16 };

export const MAP = { TERRITORY_SIZE: 8, TERRITORIES: 9, SEED: 5 };

export const RULES = {
  startGold: 210,
  trackCost: 2,
  trainSpeed: 1,
  curveSpeed: 0.6,
  citySpeed: 0.35,
  trainGap: 1.7,
  // 열차 값 = 기본가 × (1 + 0.35 × 보유 열차 수)² — 초반은 예전(×1.5씩)과 비슷, 후반에 폭주하지 않게 제곱으로
  trainCostStep: 0.35,
  fleetBase: 3,         // 열차 보유 한도: 기본 3대
  fleetPerTerritory: 1, // + 해금한 영토마다 1대
  fleetPerTheme: 3,     // + 새 테마 구역에 처음 들어갈 때마다 3대
  loopTilesPerTrain: 3, // 순환선: 운행 경로 3칸마다 1대
  upgradeCostFactor: 1.2,
  upgradeCostGrowth: 1.45,
  upgradeRateBonus: 0.3,
  stockBase: 20,
  stockPerLevel: 10,
  // 영토 해금 비용 = 기본 × 증가율^(지금까지 산 영토 수). 한 칸 살 때마다 11%씩 비싸짐 → 구역 하나(9칸)마다 약 2.6배
  // 기준 페이스: 숲 구역 약 1시간, 그다음 구역들은 1시간 → 8시간으로 점점 길게 (수익이 구역마다 약 1.8배 는다고 가정)
  territoryBaseCost: 500,
  territoryGrowth: 1.11,
  saturationPerUnit: 0.01,
  saturationMin: 0.3,
  saturationRecoverPerSec: 0.02,
  cityLevelPriceBonus: 0.15,
  // 하루 = 낮(운행) + 밤(정비). 낮 길이는 게임 시간(초), 1× 기준 실제 시간과 같다
  daySec: 150,
  firstDaySec: 90,
  // 밤마다 내는 유지비: 열차 = 기본가 × 0.15, 선로 = 연결 1칸 × 0.15, 건물 = 건설비 × 0.04 × (1 + 레벨 × 0.5)
  trainUpkeep: 0.15,
  trackUpkeep: 0.15,
  buildingUpkeep: 0.04,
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
  ore: { name: '광석', price: 1, color: '#8F8D93', tier: 'raw' },
  iron: { name: '철', price: 4, color: '#6A8297', tier: 'processed' },
  machine: { name: '기계', price: 20, color: '#A65A45', tier: 'product' },
  wood: { name: '목재', price: 1, color: '#8A6648', tier: 'raw' },
  plank: { name: '판자', price: 4, color: '#D2B37E', tier: 'processed' },
  furniture: { name: '가구', price: 20, color: '#D6B25E', tier: 'product' },
  fish: { name: '생선', price: 2, color: '#8FA8B8', tier: 'raw' },
  canned: { name: '통조림', price: 26, color: '#B9B2A2', tier: 'product' },
  wheat: { name: '밀', price: 2, color: '#D8B85A', tier: 'raw' },
  flour: { name: '밀가루', price: 5, color: '#EEE6D2', tier: 'processed' },
  coal: { name: '석탄', price: 2, color: '#3E3C3A', tier: 'raw' },
  steel: { name: '강철', price: 9, color: '#8A98A6', tier: 'processed' },
  sand: { name: '모래', price: 1, color: '#E2CF9A', tier: 'raw' },
  glass: { name: '유리', price: 8, color: '#A8D0D4', tier: 'processed' },
  fur: { name: '모피', price: 3, color: '#9A7454', tier: 'raw' },
  coat: { name: '외투', price: 32, color: '#6E4E3A', tier: 'product' },
  reed: { name: '갈대', price: 1, color: '#8AA060', tier: 'raw' },
  paper: { name: '종이', price: 5, color: '#F2EEE4', tier: 'processed' },
  sulfur: { name: '유황', price: 2, color: '#E2C94A', tier: 'raw' },
  gunpowder: { name: '화약', price: 30, color: '#4A4440', tier: 'product' },
  oil: { name: '석유', price: 2, color: '#2E2A28', tier: 'raw' },
  fuel: { name: '연료', price: 7, color: '#C8603E', tier: 'processed' },
  salt: { name: '소금', price: 2, color: '#F2F0EA', tier: 'raw' },
  wool: { name: '양털', price: 3, color: '#EEE8DA', tier: 'raw' },
  limestone: { name: '석회석', price: 2, color: '#E0D6BC', tier: 'raw' },
  dates: { name: '대추야자', price: 3, color: '#9A5A30', tier: 'raw' },
  ice: { name: '얼음', price: 2, color: '#BFE0EA', tier: 'raw' },
  clay: { name: '점토', price: 2, color: '#A86A48', tier: 'raw' },
  obsidian: { name: '흑요석', price: 4, color: '#3A3444', tier: 'raw' },
  gas: { name: '천연가스', price: 3, color: '#8AB0C8', tier: 'raw' },
  smokedfish: { name: '훈제생선', price: 6, color: '#B8885A', tier: 'processed' },
  refinedsalt: { name: '정제염', price: 5, color: '#FFFFFF', tier: 'processed' },
  yarn: { name: '실', price: 6, color: '#E8D8C0', tier: 'processed' },
  cement: { name: '시멘트', price: 7, color: '#A8A49C', tier: 'processed' },
  drieddates: { name: '말린대추', price: 6, color: '#7A4428', tier: 'processed' },
  leather: { name: '가죽', price: 7, color: '#8A5A3A', tier: 'processed' },
  frozenfish: { name: '냉동생선', price: 7, color: '#A8C8D8', tier: 'processed' },
  brick: { name: '벽돌', price: 6, color: '#B8583E', tier: 'processed' },
  acid: { name: '황산', price: 7, color: '#D8D06A', tier: 'processed' },
  polished: { name: '연마석', price: 8, color: '#5A4E6E', tier: 'processed' },
  plastic: { name: '플라스틱', price: 7, color: '#E8A0A0', tier: 'processed' },
  boat: { name: '어선', price: 40, color: '#5E8A9A', tier: 'product' },
  bread: { name: '빵', price: 22, color: '#D8A050', tier: 'product' },
  cloth: { name: '옷감', price: 24, color: '#C86A6A', tier: 'product' },
  locomotive: { name: '기관차', price: 70, color: '#2F2D33', tier: 'product' },
  girder: { name: '교량자재', price: 35, color: '#7A8A96', tier: 'product' },
  lamp: { name: '램프', price: 30, color: '#E8C060', tier: 'product' },
  sweets: { name: '대추과자', price: 24, color: '#A8603A', tier: 'product' },
  sled: { name: '썰매', price: 26, color: '#B8402E', tier: 'product' },
  book: { name: '책', price: 28, color: '#5E3A6E', tier: 'product' },
  housekit: { name: '주택자재', price: 26, color: '#C89A6A', tier: 'product' },
  jewelry: { name: '장신구', price: 40, color: '#9A7ACA', tier: 'product' },
  car: { name: '자동차', price: 80, color: '#C8402E', tier: 'product' },
  toy: { name: '장난감', price: 24, color: '#E8B040', tier: 'product' },
};

// 화물 등급: 열차 종류가 실을 수 있는 화물을 가른다
export const CARGO_TIERS = { raw: '원자재', processed: '가공품', product: '완제품' };

// 열차 종류. tiers = 실을 수 있는 등급. 모든 열차가 시설에서 싣고 내리며, 저장소에도 넣고 꺼낼 수 있다(자기 등급 화물만).
// 가격 = cost × costGrowth^(전체 보유 열차 수)
export const TRAIN_TYPES = {
  raw: { name: '원자재 열차', tiers: ['raw'], cars: 4, carCapacity: 6, speed: 0.8, cost: 30,
    body: '#4A4038', trim: '#B8402E', summary: '광석·목재를 많이, 느리게' },
  processed: { name: '가공품 열차', tiers: ['processed'], cars: 3, carCapacity: 5, speed: 1.0, cost: 60,
    body: '#3A4E60', trim: '#C99A4A', summary: '철·판자 운반' },
  product: { name: '완제품 열차', tiers: ['product'], cars: 2, carCapacity: 4, speed: 1.3, cost: 120,
    body: '#6E2E28', trim: '#D6B25E', summary: '기계·가구를 빠르게' },
};
export const TRAIN_MENU = ['raw', 'processed', 'product'];

export const BUILDINGS = {
  mine: { name: '광산', kind: 'producer', cost: 15, rate: 0.5, output: 'ore', resource: 'ore',
    summary: '광석을 생산해요', placement: '광석 자원 칸에 짓고, 바로 옆으로 선로를 지나가게 해요' },
  lumber: { name: '벌목장', kind: 'producer', cost: 15, rate: 0.5, output: 'wood', resource: 'wood',
    summary: '목재를 생산해요', placement: '목재 자원 칸에 짓고, 바로 옆으로 선로를 지나가게 해요' },
  smelter: { name: '제련소', kind: 'processor', cost: 40, rate: 0.4, inputs: { ore: 2 }, output: 'iron',
    summary: '광석 2 → 철 1', placement: '직선 선로 칸 위에 지어요' },
  sawmill: { name: '제재소', kind: 'processor', cost: 40, rate: 0.4, inputs: { wood: 2 }, output: 'plank',
    summary: '목재 2 → 판자 1', placement: '직선 선로 칸 위에 지어요' },
  factory: { name: '공장', kind: 'processor', cost: 150, rate: 0.25, inputs: { iron: 2, plank: 1 }, output: 'machine',
    summary: '철 2 + 판자 1 → 기계 1', placement: '직선 선로 칸 위에 지어요' },
  workshop: { name: '가구공방', kind: 'processor', cost: 150, rate: 0.25, inputs: { plank: 2, iron: 1 }, output: 'furniture',
    summary: '판자 2 + 철 1 → 가구 1', placement: '직선 선로 칸 위에 지어요' },
  // ── 바다·해안 테마 (theme: 그 테마 구역을 처음 열면 건설 목록에 나타남) ──
  fishery: { name: '어장', kind: 'producer', theme: 'coast', cost: 25, rate: 0.5, output: 'fish', resource: 'fish', onWater: true,
    summary: '생선을 잡아요', placement: '물 위 물고기 칸에 짓고, 바로 옆 땅으로 선로를 지나가게 해요' },
  cannery: { name: '통조림공장', kind: 'processor', theme: 'coast', cost: 120, rate: 0.3, inputs: { smokedfish: 2, refinedsalt: 1 }, output: 'canned',
    summary: '훈제생선 2 + 정제염 1 → 통조림 1', placement: '직선 선로 칸 위에 지어요' },
  // ── 나머지 테마 (생산 = 자원 칸 + 옆 직선 선로, 가공 = 직선 선로 위) ──
  farm: { name: '농장', kind: 'producer', theme: 'farm', cost: 20, rate: 0.6, output: 'wheat', resource: 'wheat',
    summary: '밀을 키워요', placement: '밀 자원 칸에 짓고, 바로 옆으로 선로를 지나가게 해요' },
  mill: { name: '제분소', kind: 'processor', theme: 'farm', cost: 50, rate: 0.4, inputs: { wheat: 2 }, output: 'flour',
    summary: '밀 2 → 밀가루 1', placement: '직선 선로 칸 위에 지어요' },
  colliery: { name: '탄광', kind: 'producer', theme: 'highland', cost: 25, rate: 0.5, output: 'coal', resource: 'coal',
    summary: '석탄을 캐요', placement: '석탄 자원 칸에 짓고, 바로 옆으로 선로를 지나가게 해요' },
  steelworks: { name: '제강소', kind: 'processor', theme: 'highland', cost: 90, rate: 0.3, inputs: { iron: 2, coal: 1 }, output: 'steel',
    summary: '철 2 + 석탄 1 → 강철 1', placement: '직선 선로 칸 위에 지어요' },
  sandpit: { name: '채사장', kind: 'producer', theme: 'desert', cost: 20, rate: 0.6, output: 'sand', resource: 'sand',
    summary: '모래를 퍼요', placement: '모래 자원 칸에 짓고, 바로 옆으로 선로를 지나가게 해요' },
  glassworks: { name: '유리공장', kind: 'processor', theme: 'desert', cost: 80, rate: 0.3, inputs: { sand: 2, limestone: 1 }, output: 'glass',
    summary: '모래 2 + 석회석 1 → 유리 1', placement: '직선 선로 칸 위에 지어요' },
  lodge: { name: '사냥막', kind: 'producer', theme: 'snow', cost: 30, rate: 0.4, output: 'fur', resource: 'fur',
    summary: '모피를 모아요', placement: '모피 자원 칸에 짓고, 바로 옆으로 선로를 지나가게 해요' },
  tailor: { name: '재봉소', kind: 'processor', theme: 'snow', cost: 130, rate: 0.25, inputs: { leather: 2, yarn: 1 }, output: 'coat',
    summary: '가죽 2 + 실 1 → 외투 1', placement: '직선 선로 칸 위에 지어요' },
  reedbed: { name: '갈대밭', kind: 'producer', theme: 'marsh', cost: 20, rate: 0.6, output: 'reed', resource: 'reed',
    summary: '갈대를 베요', placement: '갈대 자원 칸에 짓고, 바로 옆으로 선로를 지나가게 해요' },
  papermill: { name: '제지소', kind: 'processor', theme: 'marsh', cost: 50, rate: 0.4, inputs: { reed: 2 }, output: 'paper',
    summary: '갈대 2 → 종이 1', placement: '직선 선로 칸 위에 지어요' },
  sulfurpit: { name: '유황 채굴장', kind: 'producer', theme: 'volcano', cost: 30, rate: 0.5, output: 'sulfur', resource: 'sulfur',
    summary: '유황을 캐요', placement: '유황 자원 칸에 짓고, 바로 옆으로 선로를 지나가게 해요' },
  powderworks: { name: '화약공장', kind: 'processor', theme: 'volcano', cost: 160, rate: 0.25, inputs: { acid: 2, coal: 1 }, output: 'gunpowder',
    summary: '황산 2 + 석탄 1 → 화약 1', placement: '직선 선로 칸 위에 지어요' },
  oilwell: { name: '유정', kind: 'producer', theme: 'oilfield', cost: 30, rate: 0.5, output: 'oil', resource: 'oil',
    summary: '석유를 뽑아요', placement: '석유 자원 칸에 짓고, 바로 옆으로 선로를 지나가게 해요' },
  refinery: { name: '정유소', kind: 'processor', theme: 'oilfield', cost: 70, rate: 0.35, inputs: { oil: 2 }, output: 'fuel',
    summary: '석유 2 → 연료 1', placement: '직선 선로 칸 위에 지어요' },
  // ── 테마별 두 번째 자원 수집 ──
  saltpan: { name: '염전', kind: 'producer', theme: 'coast', cost: 25, rate: 0.5, output: 'salt', resource: 'salt',
    summary: '소금을 말려요', placement: '소금 자원 칸에 짓고, 바로 옆으로 선로를 지나가게 해요' },
  ranch: { name: '목장', kind: 'producer', theme: 'farm', cost: 30, rate: 0.4, output: 'wool', resource: 'wool',
    summary: '양털을 깎아요', placement: '양 자원 칸에 짓고, 바로 옆으로 선로를 지나가게 해요' },
  quarry: { name: '채석장', kind: 'producer', theme: 'highland', cost: 25, rate: 0.5, output: 'limestone', resource: 'limestone',
    summary: '석회석을 캐요', placement: '석회석 자원 칸에 짓고, 바로 옆으로 선로를 지나가게 해요' },
  grove: { name: '대추야자 농원', kind: 'producer', theme: 'desert', cost: 25, rate: 0.45, output: 'dates', resource: 'dates',
    summary: '대추야자를 따요', placement: '대추야자 자원 칸에 짓고, 바로 옆으로 선로를 지나가게 해요' },
  icehouse: { name: '얼음 채취장', kind: 'producer', theme: 'snow', cost: 25, rate: 0.5, output: 'ice', resource: 'ice',
    summary: '얼음을 잘라요', placement: '얼음 자원 칸에 짓고, 바로 옆으로 선로를 지나가게 해요' },
  claypit: { name: '점토 채취장', kind: 'producer', theme: 'marsh', cost: 20, rate: 0.55, output: 'clay', resource: 'clay',
    summary: '점토를 퍼요', placement: '점토 자원 칸에 짓고, 바로 옆으로 선로를 지나가게 해요' },
  obsidianpit: { name: '흑요석 채석장', kind: 'producer', theme: 'volcano', cost: 35, rate: 0.35, output: 'obsidian', resource: 'obsidian',
    summary: '흑요석을 캐요', placement: '흑요석 자원 칸에 짓고, 바로 옆으로 선로를 지나가게 해요' },
  gaswell: { name: '가스정', kind: 'producer', theme: 'oilfield', cost: 30, rate: 0.45, output: 'gas', resource: 'gas',
    summary: '천연가스를 뽑아요', placement: '천연가스 자원 칸에 짓고, 바로 옆으로 선로를 지나가게 해요' },
  // ── 테마별 가공·제작 (v2.1: 테마마다 생산 2 · 가공 2 · 제작 2) ──
  smokehouse: { name: '훈제소', kind: 'processor', theme: 'coast', cost: 45, rate: 0.4, inputs: { fish: 2, wood: 1 }, output: 'smokedfish',
    summary: '생선 2 + 목재 1 → 훈제생선 1', placement: '직선 선로 칸 위에 지어요' },
  saltworks: { name: '제염소', kind: 'processor', theme: 'coast', cost: 40, rate: 0.4, inputs: { salt: 2 }, output: 'refinedsalt',
    summary: '소금 2 → 정제염 1', placement: '직선 선로 칸 위에 지어요' },
  shipyard: { name: '조선소', kind: 'processor', theme: 'coast', cost: 220, rate: 0.18, inputs: { plank: 3, steel: 1 }, output: 'boat',
    summary: '판자 3 + 강철 1 → 어선 1', placement: '직선 선로 칸 위에 지어요' },
  spinnery: { name: '방적소', kind: 'processor', theme: 'farm', cost: 45, rate: 0.4, inputs: { wool: 2 }, output: 'yarn',
    summary: '양털 2 → 실 1', placement: '직선 선로 칸 위에 지어요' },
  bakery: { name: '제빵소', kind: 'processor', theme: 'farm', cost: 110, rate: 0.3, inputs: { flour: 2, refinedsalt: 1 }, output: 'bread',
    summary: '밀가루 2 + 정제염 1 → 빵 1', placement: '직선 선로 칸 위에 지어요' },
  weavery: { name: '직물공장', kind: 'processor', theme: 'farm', cost: 120, rate: 0.28, inputs: { yarn: 3 }, output: 'cloth',
    summary: '실 3 → 옷감 1', placement: '직선 선로 칸 위에 지어요' },
  cementworks: { name: '시멘트공장', kind: 'processor', theme: 'highland', cost: 60, rate: 0.35, inputs: { limestone: 2, clay: 1 }, output: 'cement',
    summary: '석회석 2 + 점토 1 → 시멘트 1', placement: '직선 선로 칸 위에 지어요' },
  locoworks: { name: '기관차공장', kind: 'processor', theme: 'highland', cost: 320, rate: 0.12, inputs: { steel: 2, machine: 1 }, output: 'locomotive',
    summary: '강철 2 + 기계 1 → 기관차 1', placement: '직선 선로 칸 위에 지어요' },
  girderworks: { name: '교량공장', kind: 'processor', theme: 'highland', cost: 180, rate: 0.22, inputs: { steel: 1, cement: 2 }, output: 'girder',
    summary: '강철 1 + 시멘트 2 → 교량자재 1', placement: '직선 선로 칸 위에 지어요' },
  dryer: { name: '건조장', kind: 'processor', theme: 'desert', cost: 40, rate: 0.45, inputs: { dates: 2 }, output: 'drieddates',
    summary: '대추야자 2 → 말린대추 1', placement: '직선 선로 칸 위에 지어요' },
  lampworks: { name: '램프공방', kind: 'processor', theme: 'desert', cost: 150, rate: 0.25, inputs: { glass: 2, fuel: 1 }, output: 'lamp',
    summary: '유리 2 + 연료 1 → 램프 1', placement: '직선 선로 칸 위에 지어요' },
  confectionery: { name: '과자점', kind: 'processor', theme: 'desert', cost: 120, rate: 0.28, inputs: { drieddates: 2, flour: 1 }, output: 'sweets',
    summary: '말린대추 2 + 밀가루 1 → 대추과자 1', placement: '직선 선로 칸 위에 지어요' },
  tannery: { name: '무두질소', kind: 'processor', theme: 'snow', cost: 55, rate: 0.4, inputs: { fur: 2 }, output: 'leather',
    summary: '모피 2 → 가죽 1', placement: '직선 선로 칸 위에 지어요' },
  coldstore: { name: '냉동창고', kind: 'processor', theme: 'snow', cost: 55, rate: 0.4, inputs: { ice: 1, fish: 2 }, output: 'frozenfish',
    summary: '얼음 1 + 생선 2 → 냉동생선 1', placement: '직선 선로 칸 위에 지어요' },
  sledworks: { name: '썰매공방', kind: 'processor', theme: 'snow', cost: 130, rate: 0.26, inputs: { leather: 1, plank: 2 }, output: 'sled',
    summary: '가죽 1 + 판자 2 → 썰매 1', placement: '직선 선로 칸 위에 지어요' },
  brickworks: { name: '벽돌공장', kind: 'processor', theme: 'marsh', cost: 55, rate: 0.4, inputs: { clay: 2, coal: 1 }, output: 'brick',
    summary: '점토 2 + 석탄 1 → 벽돌 1', placement: '직선 선로 칸 위에 지어요' },
  printshop: { name: '인쇄소', kind: 'processor', theme: 'marsh', cost: 140, rate: 0.25, inputs: { paper: 2, leather: 1 }, output: 'book',
    summary: '종이 2 + 가죽 1 → 책 1', placement: '직선 선로 칸 위에 지어요' },
  builder: { name: '건축자재공장', kind: 'processor', theme: 'marsh', cost: 130, rate: 0.26, inputs: { brick: 2, plank: 1 }, output: 'housekit',
    summary: '벽돌 2 + 판자 1 → 주택자재 1', placement: '직선 선로 칸 위에 지어요' },
  acidworks: { name: '황산공장', kind: 'processor', theme: 'volcano', cost: 55, rate: 0.4, inputs: { sulfur: 2 }, output: 'acid',
    summary: '유황 2 → 황산 1', placement: '직선 선로 칸 위에 지어요' },
  polisher: { name: '연마소', kind: 'processor', theme: 'volcano', cost: 65, rate: 0.35, inputs: { obsidian: 2 }, output: 'polished',
    summary: '흑요석 2 → 연마석 1', placement: '직선 선로 칸 위에 지어요' },
  jeweler: { name: '장신구공방', kind: 'processor', theme: 'volcano', cost: 220, rate: 0.2, inputs: { polished: 2, glass: 1 }, output: 'jewelry',
    summary: '연마석 2 + 유리 1 → 장신구 1', placement: '직선 선로 칸 위에 지어요' },
  chemworks: { name: '화학공장', kind: 'processor', theme: 'oilfield', cost: 70, rate: 0.35, inputs: { gas: 2 }, output: 'plastic',
    summary: '천연가스 2 → 플라스틱 1', placement: '직선 선로 칸 위에 지어요' },
  autoworks: { name: '자동차공장', kind: 'processor', theme: 'oilfield', cost: 380, rate: 0.1, inputs: { steel: 2, fuel: 1, machine: 1 }, output: 'car',
    summary: '강철 2 + 연료 1 + 기계 1 → 자동차 1', placement: '직선 선로 칸 위에 지어요' },
  toyworks: { name: '장난감공장', kind: 'processor', theme: 'oilfield', cost: 120, rate: 0.28, inputs: { plastic: 2, plank: 1 }, output: 'toy',
    summary: '플라스틱 2 + 판자 1 → 장난감 1', placement: '직선 선로 칸 위에 지어요' },
  depot: { name: '저장소', kind: 'depot', hub: true, cost: 60, footprint: [2, 1], capacityBase: 60, capacityPerLevel: 40,
    summary: '화물을 보관하는 거점 · 용량 60', placement: '빈 땅 2칸에 지어요 (R: 회전). 맞닿게 그린 선로와 연결돼요' },
  city: { name: '마을', kind: 'city', hub: true, cost: 0, footprint: 2 },
};

// 건설 목록 순서. 건설 탭은 역할별(자원 생산 / 가공 / 제작 / 거점)로 나누고, 각 탭 안에서는 이 순서(테마 순)대로 보인다.
export const BUILD_MENU = [
  'mine', 'lumber', 'fishery', 'saltpan', 'farm', 'ranch', 'colliery', 'quarry', 'sandpit', 'grove',
  'lodge', 'icehouse', 'reedbed', 'claypit', 'sulfurpit', 'obsidianpit', 'oilwell', 'gaswell',
  'smelter', 'sawmill', 'smokehouse', 'saltworks', 'mill', 'spinnery', 'steelworks', 'cementworks', 'glassworks', 'dryer',
  'tannery', 'coldstore', 'papermill', 'brickworks', 'acidworks', 'polisher', 'refinery', 'chemworks',
  'factory', 'workshop', 'cannery', 'shipyard', 'bakery', 'weavery', 'locoworks', 'girderworks', 'lampworks', 'confectionery',
  'tailor', 'sledworks', 'printshop', 'builder', 'powderworks', 'jeweler', 'autoworks', 'toyworks',
  'depot',
];

// 건물 역할: 생산(자원) / 가공(가공품을 만듦) / 제작(완제품을 만듦) / 거점
export function roleOf(def) {
  if (def.kind === 'producer') return 'produce';
  if (def.kind === 'processor') return CARGO[def.output].tier === 'product' ? 'craft' : 'process';
  return 'hub';
}
export const ROLES = { produce: '자원 생산', process: '가공', craft: '제작', hub: '거점' };

// 마을 레벨업에 필요한 누적 판매액
export const CITY_LEVELS = [40, 150, 450, 1200, 3000, 8000, 20000, 50000];

// ── 맵: 9×9 영토(영토 1개 = 8×8칸). 3×3 영토씩 묶은 9개 구역마다 테마가 있다 ──
// 구역 배치 [bj][bi] (bi = i 방향, bj = j 방향). 가운데가 숲(시작).
export const THEME_LAYOUT = [
  ['snow', 'highland', 'volcano'],
  ['marsh', 'forest', 'desert'],
  ['coast', 'farm', 'oilfield'],
];

// 자원 칸. future = 지형만 먼저 깔고 생산 건물은 다음 단계에 추가
export const RESOURCES = {
  ore: { name: '광석' }, wood: { name: '목재' },
  fish: { name: '물고기', onWater: true }, wheat: { name: '밀' }, coal: { name: '석탄' }, sand: { name: '모래' },
  fur: { name: '모피' }, reed: { name: '갈대' }, sulfur: { name: '유황' }, oil: { name: '석유' },
  salt: { name: '소금' }, wool: { name: '양' }, limestone: { name: '석회석' }, dates: { name: '대추야자' },
  ice: { name: '얼음' }, clay: { name: '점토' }, obsidian: { name: '흑요석' }, gas: { name: '천연가스' },
};

// 지면 종류: land 외에는 선로·건물 불가
export const GROUNDS = {
  // clearCost: 지형 정리(기술 「측량 공사」)로 평지로 만드는 값
  land: { name: '땅' }, water: { name: '물', clearCost: 160, clearVerb: '메우기' }, rock: { name: '바위산', clearCost: 90, clearVerb: '깎아내기' },
  dense: { name: '울창한 숲', clearCost: 40, clearVerb: '벌채' }, lava: { name: '용암', clearCost: 220, clearVerb: '식혀 메우기' },
  dune: { name: '모래 언덕', clearCost: 50, clearVerb: '고르기' }, tar: { name: '타르 웅덩이', clearCost: 110, clearVerb: '메우기' },
};

// 테마: 땅 색 2가지(바둑판 무늬), 물 색, 생성 규칙(gen)과 마을 이름·선호 화물
export const THEMES = {
  forest: { name: '숲', land: ['#7F9461', '#86996A'], water: '#7FA3AE', obstacle: 'dense', scenery: 'pine',
    gen: { obstacle: 0.74, resources: { wood: 0.07, ore: 0.025 } },
    towns: [{ name: '숲속마을', demand: { furniture: 1.6, paper: 1.5, book: 1.8, lamp: 1.6 } }, { name: '솔밭마을', demand: { machine: 1.4, canned: 1.5, housekit: 1.8, toy: 1.6 } }] },
  coast: { name: '바다·해안', land: ['#C9BC92', '#BFB287'], water: '#5F8EA0', sea: true,
    gen: { obstacle: 0.8, resources: { fish: 0.14, salt: 0.05, wood: 0.015 } },
    towns: [{ name: '항구마을', demand: { machine: 1.5, fuel: 1.8, steel: 1.4, boat: 1.6, bread: 1.5 } }, { name: '등대마을', demand: { furniture: 1.5, glass: 1.6, lamp: 2, cloth: 1.5 } }] },
  farm: { name: '평원·농장', land: ['#A3AE6C', '#B3B676'], water: '#7FA3AE', obstacle: 'dense',
    gen: { obstacle: 0.84, resources: { wheat: 0.07, wool: 0.05, wood: 0.015 } },
    towns: [{ name: '들판마을', demand: { machine: 1.5, fuel: 1.5, car: 1.8, housekit: 1.6 } }, { name: '풍차마을', demand: { plank: 1.4, refinedsalt: 1.5, book: 1.6, toy: 1.6 } }] },
  highland: { name: '광산 고원', land: ['#A89A80', '#B1A38A'], water: '#7FA3AE', obstacle: 'rock',
    gen: { obstacle: 0.7, resources: { ore: 0.05, coal: 0.05, limestone: 0.05 } },
    towns: [{ name: '광부마을', demand: { machine: 2, canned: 1.8, gunpowder: 2, bread: 1.6, lamp: 1.6 } }] },
  desert: { name: '사막', land: ['#D7C08E', '#CDB583'], water: '#6FA2A8', obstacle: 'dune', oasis: true,
    gen: { obstacle: 0.76, resources: { sand: 0.06, dates: 0.05 } },
    towns: [{ name: '오아시스마을', demand: { furniture: 1.6, ice: 2.2, frozenfish: 1.8, cloth: 1.6 } }] },
  snow: { name: '설산', land: ['#E4E6E0', '#D8DDD6'], water: '#9FBCC6', obstacle: 'rock', snowy: true, scenery: 'pine',
    gen: { obstacle: 0.79, resources: { fur: 0.05, ice: 0.05, ore: 0.02, wood: 0.02 } },
    towns: [{ name: '눈꽃마을', demand: { furniture: 2, canned: 2, fuel: 1.8, sweets: 2, bread: 1.6 } }] },
  marsh: { name: '호수·습지', land: ['#7E8E5E', '#748656'], water: '#6E8E86', ponds: true,
    gen: { obstacle: 0.77, resources: { reed: 0.06, clay: 0.05, wood: 0.02 } },
    towns: [{ name: '호숫가마을', demand: { furniture: 2, steel: 1.5, jewelry: 1.8, boat: 1.5 } }, { name: '갈대마을', demand: { machine: 1.4, coat: 1.5, sled: 1.4, girder: 1.6 } }] },
  volcano: { name: '화산 지대', land: ['#8C7A6C', '#82705F'], water: '#7FA3AE', obstacle: 'lava',
    gen: { obstacle: 0.77, resources: { sulfur: 0.05, obsidian: 0.05, ore: 0.02 } },
    towns: [{ name: '온천마을', demand: { machine: 1.6, coat: 1.6, ice: 1.8, sweets: 1.6, book: 1.5 } }] },
  oilfield: { name: '유전 지대', land: ['#B9A47A', '#AF9A70'], water: '#7FA3AE', obstacle: 'tar',
    gen: { obstacle: 0.77, resources: { oil: 0.05, gas: 0.05, ore: 0.015 } },
    towns: [{ name: '유전마을', demand: { machine: 1.8, steel: 1.8, locomotive: 1.6, girder: 1.5 } }, { name: '정유마을', demand: { furniture: 1.4, coat: 1.4, ice: 1.7, jewelry: 1.6, cloth: 1.5 } }] },
};

export const START_TERRITORY = { ti: 4, tj: 4 };

// 저장소에서 노선별·화물별 처리
export const DEPOT_MODES = { store: '넣기', take: '꺼내기', pass: '통과' };

// 건물 크기 [i칸, j칸]. 숫자면 정사각형, [긴 변, 짧은 변]이면 axis에 따라 돌린다
export function extentOf(def, axis = 'i') {
  const f = def.footprint || 1;
  if (typeof f === 'number') return [f, f];
  return axis === 'j' ? [f[1], f[0]] : [f[0], f[1]];
}

export const GOALS = [
  { id: 'route', text: '마을과 이어진 선로를 까세요', hint: '선로 도구(2)로 마을에서 드래그해요. 지나온 칸으로 돌아오면 고리가 돼요' },
  { id: 'mine', text: '광석 자원 위에 광산을 지으세요', hint: '회색 돌(광석) 칸을 클릭하고 [광산 짓기]' },
  { id: 'connect', text: '광산 옆으로 선로를 지나가게 하세요', hint: '광산 칸 바로 옆으로 선로가 지나가게 이어요 (커브여도 괜찮아요)' },
  { id: 'train', text: '노선에 열차를 배치하세요', hint: '선로를 클릭하고 [열차 넣기]' },
  { id: 'iron', text: '제련소를 거쳐 철을 파세요', hint: '광산을 지난 뒤의 직선 선로를 클릭하고 [건설] → [제련소]' },
  { id: 'demand', text: '마을이 좋아하는 화물(★)을 파세요', hint: '마을을 클릭하면 선호 화물이 보여요' },
  { id: 'territory', text: '새 영토를 해금하세요', hint: '지도 가장자리의 해금 버튼을 눌러요' },
  { id: 'depot', text: '저장소를 짓고 화물을 넣으세요', hint: '빈 땅을 클릭해 저장소를 짓고(R: 회전), 저장소에 닿게 선로를 그려요' },
  { id: 'advanced', text: '기계나 가구를 파세요', hint: '철과 판자를 함께 모아야 해요. 저장소로 노선끼리 화물을 주고받을 수 있어요' },
];

// 체험형 튜토리얼 단계 (데이터만 정의, 진행 판정은 TutorialService).
// 칸 좌표는 시작 영토 안의 로컬 [i, j] — MapGenerator의 시작 영토 배치와 맞춰 둔다.
export const TUTORIAL = {
  // 마을에서 나가 광산 옆·제련소 자리를 지나 다시 마을로 돌아오는 순환선 (왕복선은 열차 1대뿐이라)
  path: [[1, 2], [2, 2], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [6, 2], [6, 3], [5, 3], [4, 3], [3, 3], [2, 3], [1, 3]],
  mine: [4, 0],
  smelter: [5, 1],
  bonus: 50,
  steps: [
    { id: 'welcome', title: '어서 오세요, 철도 감독님!', text: '마을에서 출발하는 철도를 놓아 돈을 벌어 봐요. 하나씩 직접 해 보면서 배워요.', button: '시작하기' },
    { id: 'pan', title: '지도 둘러보기', text: '지도의 빈 곳을 마우스로 누른 채 끌어서 움직여 보세요. 휠로 확대·축소도 돼요.', tools: ['select'] },
    { id: 'pickTrack', title: '선로 도구 고르기', text: '아래 가운데의 [선로] 버튼을 눌러 주세요. 키보드 2도 돼요.', ui: 'tool:track', tools: ['track'] },
    { id: 'drawTrack', title: '선로 깔기', text: '마을에서 시작해 반짝이는 안내선을 따라 끌어 주세요. 중간에 손을 떼도 이어서 그릴 수 있어요. 한 바퀴 돌아 마을로 돌아오면 순환선 완성!', map: 'path', tools: ['track'] },
    { id: 'placeMine', title: '광산 짓기', text: '반짝이는 광석 칸을 클릭하고 [광산 짓기]를 누르세요. 바로 옆을 지나는 선로의 열차가 광석을 실어 가요.', map: 'mine', uis: ['build:mine'], tools: ['select'], builds: ['mine'] },
    { id: 'pickTrain', title: '원자재 열차 넣기', text: '반짝이는 선로를 클릭하고 [열차 넣기] → [원자재 열차]를 고르세요.', map: 'route', uis: ['menu:train', 'train:raw'], tools: ['select'], trains: ['raw'] },
    { id: 'startDay', title: '하루를 시작해요', text: '이 게임은 하루 단위로 흘러요. 밤에는 시간이 멈춰 있어서 마음껏 짓고, 낮에는 열차가 달리며 돈을 벌어요. 오른쪽 위 [☀ 1일차 시작]을 누르세요 (Space).', ui: 'day:start', tools: ['select'] },
    { id: 'watch', title: '첫 운행!', text: '열차가 광석을 싣고 마을로 돌아와 팔 때까지 지켜보세요. 마을에 도착하면 골드가 들어와요. 낮에는 짓기를 할 수 없어요.', tools: ['select'] },
    { id: 'waitNight', title: '해가 지기를 기다려요', text: '오른쪽 위 막대가 다 차면 밤이 와요. 첫날은 짧아요!', tools: ['select'] },
    { id: 'readReport', title: '하루 정산', text: '밤마다 그날 번 돈과 유지비(열차·선로·건물)가 정산돼요. 유지비보다 많이 벌어야 커질 수 있어요. [밤 시작]을 누르세요.', ui: 'report:close', tools: ['select'] },
    { id: 'placeSmelter', title: '더 비싸게 팔기: 제련소', text: '광석을 철로 바꾸면 4배 값이에요! 반짝이는 선로 칸을 클릭하고 [건설] → [제련소]를 고르세요. 선로가 건물을 관통해요.', map: 'smelter', uis: ['menu:build', 'build:smelter'], tools: ['select'], builds: ['smelter'] },
    { id: 'pickProcessed', title: '가공품 열차 넣기', text: '원자재 열차는 철을 못 실어요! 선로를 클릭하고 [열차 넣기] → [가공품 열차]를 고르세요.', map: 'route', uis: ['menu:train', 'train:processed'], tools: ['select'], trains: ['processed'] },
    { id: 'openSkills', title: '기술 포인트가 생겼어요', text: '목표를 이룰 때마다 기술 포인트가 쌓여요. 아래 [기술] 버튼(K)을 눌러 보세요.', ui: 'dock:skills', tools: ['select'], skills: true },
    { id: 'learnSpeed', title: '첫 기술 배우기', text: '가운데 반짝이는 [급행 운행]을 누르고 오른쪽 [배우기]를 누르세요. 배속 3×가 열려요.', uis: ['skill:core.speed', 'skill:learn'], tools: ['select'], skills: true },
    { id: 'startDay2', title: '둘째 날', text: '기술 창을 닫고(Esc) [☀ 2일차 시작]을 누르세요. 제련소와 새 열차가 함께 일하는 하루예요.', ui: 'day:start', tools: ['select'] },
    { id: 'useSpeed', title: '빠르게 감기', text: '왼쪽 아래 [3×] 버튼을 눌러 보세요. 하루가 세 배 빨리 흘러요.', ui: 'speed:3', tools: ['select'] },
    { id: 'done', title: '완벽해요!', text: '원자재 열차는 광석을 제련소에, 가공품 열차는 철을 마을로 날라요. 보너스 50G! 낮에 벌고 밤에 꾸미며 땅을 넓혀 보세요. 땅을 사면 기술 포인트가 생겨요. Tab을 누르면 목표와 노선을 볼 수 있어요.', button: '자유롭게 플레이' },
  ],
};
