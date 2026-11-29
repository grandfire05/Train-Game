// 화물 · 화물칸 종류 · 열차 생김새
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
  // v6.6 강철 시대
  coke: { name: '코크스', price: 5, color: '#3A3634', tier: 'processed' },
  tar: { name: '콜타르', price: 3, color: '#1E1A18', tier: 'processed' },
  pigiron: { name: '선철', price: 8, color: '#5E6A74', tier: 'processed' },
  slag: { name: '슬래그', price: 1, color: '#8C8478', tier: 'processed' },
  rail: { name: '레일', price: 30, color: '#9AA4AE', tier: 'product' },
  sleeper: { name: '침목', price: 18, color: '#6A4A30', tier: 'product' },
  // v6.7 광산 대륙에서만 나는 원자재와 그 가공품
  manganese: { name: '망간', price: 4, color: '#7A5E7A', tier: 'raw' },
  ironsand: { name: '사철', price: 2, color: '#4A4A52', tier: 'raw' },
  hardwood: { name: '참나무', price: 3, color: '#8A5A34', tier: 'raw' },
  alloy: { name: '망간강', price: 16, color: '#9A8AA6', tier: 'processed' },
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
  // v7.3 화학 시대 (유전 대륙)
  latex: { name: '라텍스', price: 2, color: '#E8E2D0', tier: 'raw' },
  phosphate: { name: '인광석', price: 2, color: '#B8A888', tier: 'raw' },
  naphtha: { name: '나프타', price: 7, color: '#C8B86A', tier: 'processed' },
  asphalt: { name: '아스팔트', price: 6, color: '#2A2826', tier: 'processed' },
  rubber: { name: '고무', price: 9, color: '#4A4540', tier: 'processed' },
  fertilizer: { name: '비료', price: 8, color: '#9AB06A', tier: 'processed' },
  tire: { name: '타이어', price: 45, color: '#26241F', tier: 'product' },
  paving: { name: '포장재', price: 40, color: '#6A6662', tier: 'product' },
  // v7.4 전기 시대 (수력 대륙)
  copperore: { name: '구리광석', price: 2, color: '#5E9A86', tier: 'raw' },
  quartz: { name: '석영', price: 2, color: '#E6E2EE', tier: 'raw' },
  copper: { name: '구리', price: 9, color: '#C8784A', tier: 'processed' },
  wire: { name: '전선', price: 12, color: '#D89A5A', tier: 'processed' },
  insulator: { name: '애자', price: 8, color: '#F0ECE2', tier: 'processed' },
  generator: { name: '발전기', price: 60, color: '#4E6A7A', tier: 'product' },
  bulb: { name: '전구', price: 38, color: '#F2D27A', tier: 'product' },
  telekit: { name: '전신 자재', price: 50, color: '#8A6A4E', tier: 'product' },
  // v7.5 기계 시대 (공업 대륙)
  nickelore: { name: '니켈광석', price: 2, color: '#7E8A6E', tier: 'raw' },
  bauxite: { name: '보크사이트', price: 2, color: '#B8603E', tier: 'raw' },
  nickel: { name: '니켈', price: 10, color: '#A8B0A0', tier: 'processed' },
  aluminium: { name: '알루미늄', price: 11, color: '#C8CCD2', tier: 'processed' },
  bearing: { name: '베어링', price: 14, color: '#8E949C', tier: 'processed' },
  motor: { name: '모터', price: 22, color: '#5A7A8A', tier: 'processed' },
  engine: { name: '엔진', price: 70, color: '#4A4E54', tier: 'product' },
  machinetool: { name: '공작기계', price: 85, color: '#6A7E6A', tier: 'product' },
  tractor: { name: '트랙터', price: 110, color: '#B8762E', tier: 'product' },
  // v7.6 컨테이너 시대 (항만 대륙)
  zincore: { name: '아연광석', price: 2, color: '#8A9AA6', tier: 'raw' },
  tinore: { name: '주석광석', price: 2, color: '#5E5A56', tier: 'raw' },
  zinc: { name: '아연', price: 10, color: '#B6C2CA', tier: 'processed' },
  tin: { name: '주석', price: 10, color: '#D6D8DC', tier: 'processed' },
  galvanized: { name: '아연도금강판', price: 16, color: '#9AAAB4', tier: 'processed' },
  container: { name: '컨테이너', price: 90, color: '#C8503E', tier: 'product' },
  crane: { name: '크레인', price: 140, color: '#E0A830', tier: 'product' },
  appliance: { name: '가전제품', price: 95, color: '#E8E6E0', tier: 'product' },
};

// 화물 등급: 열차 종류가 실을 수 있는 화물을 가른다
export const CARGO_TIERS = { raw: '원자재', processed: '가공품', product: '완제품' };

// 열차 종류. tiers = 실을 수 있는 등급. 모든 열차가 시설에서 싣고 내리며, 저장소에도 넣고 꺼낼 수 있다(자기 등급 화물만).
// 가격 = cost × costGrowth^(전체 보유 열차 수)
// v5.0 열차 한 종류 (모든 화물). 생김새만
// v6.3 화물칸 종류. holds = 실을 수 있는 화물 형태 (bulk 원자재 · goods 가공품·완제품 · liquid 액체)
// v7.1 화물칸 한 종류: 어떤 화물이든 싣는다 (생김새는 무개차)
export const WAGON = { name: '화물칸', cap: 8, color: '#6E6A66' };
export const LIQUIDS = new Set(['oil', 'gas', 'fuel', 'acid', 'tar', 'naphtha', 'latex']);
export function formOf(k) { return LIQUIDS.has(k) ? 'liquid' : CARGO[k] && CARGO[k].tier === 'raw' ? 'bulk' : 'goods'; }
export const FORM_NAME = { bulk: '원자재', goods: '가공품·완제품', liquid: '액체' };

export const TRAIN_LOOK = { name: '화물 열차', body: '#4A4038', trim: '#B8402E' };

