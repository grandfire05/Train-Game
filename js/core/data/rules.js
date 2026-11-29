// 규칙 수치 · 지도 크기 · 그림 톤 (밸런스는 여기서)
export const TILE = { HW: 32, HH: 16 };

export const MAP = { TERRITORY_SIZE: 8, TERRITORIES: 9, SEED: 5, CONTINENT_STRIDE: 12 }; // 대륙마다 영토 9×9, 대륙 사이 바다 3영토 (오른쪽으로 이어짐)

export const RULES = {
  startGold: 350, // v7.8 튜토리얼(광산·제련소·선로·화물칸 2칸 ≈ 250G)을 마치고 조금 남게
  buildCostGrowth: 0.15, // v7.8 같은 건물을 하나 더 지을 때마다 원래 값의 +15% (n개 있으면 × (1 + 0.15n))
  trackCost: 2,
  trainSpeed: 1,
  curveSpeed: 0.6,
  citySpeed: 0.35,
  trainGap: 1.7,
  shipCap: 60, shipSpeed: 6, shipMinSec: 10, // v6.5 배: 한 번에 60개, 초당 6칸 (최소 10초)
  stopBase: 0.6, stopPerUnit: 0.04, // v6.3 정차: 싣거나 내린 게 있으면 0.6초 + 1개당 0.04초 (게임 시간)
  // v5.0 열차는 한 종류. 노선마다 열차 1대, 화물칸을 1~20칸 붙여서 길게 만든다
  // 화물칸 값 = 20 + 3 × (지금 가진 화물칸 수). 빼면 산 값 그대로 돌려받음
  wagonCost: 20,
  wagonCostStep: 3,
  wagonCapacity: 6,
  maxWagons: 20,
  // 한도는 열차가 아니라 화물칸 기준: 노선마다 운행 경로 1칸당 화물칸 1칸 (순환선은 여러 열차로 나눠도 됨, 왕복선은 열차 1대)
  wagonsPerTile: 1,
  // 전체 화물칸 한도 = 기본 12 + 해금한 영토마다 4 + 새 지역에 처음 들어갈 때마다 12
  wagonBase: 12,
  wagonPerTerritory: 8, // v7.8 4 → 8 (화물칸이 아니라 골드가 막히게)
  wagonPerTheme: 24, // v7.8 12 → 24
  upgradeCostFactor: 1.2,
  upgradeCostGrowth: 1.45,
  upgradeRateBonus: 0.3,
  byproductBuffer: 6, // v7.8 부산물 칸 = 보관량 × 6 (코크스로 Lv1: 120개 ≈ 5분 뒤 멈춤)
  stockBase: 20,
  stockPerLevel: 10,
  // v5.2: 영토 해금은 골드가 아니라 개척권(시작 1장 + 납품 프로젝트 완성마다 1장)
  // 기준 페이스: 숲 구역 약 1시간, 그다음 구역들은 1시간 → 8시간으로 점점 길게 (수익이 구역마다 약 1.8배 는다고 가정)
  startPermits: 1, permitsPerProject: 1, // v5.2 영토는 개척권으로
  saturationPerUnit: 0.01,
  saturationMin: 0.3,
  saturationRecoverPerSec: 0.008, // v7.8 마을 하나가 화물 하나를 초당 약 0.8개까지 제값에 (전엔 2개)
  // v5.0 낮밤은 배경 연출만 (게임 규칙과 무관). 게임 시간 기준 낮 150초 + 밤 90초
  daySec: 150,
  nightSec: 90,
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

