// 지도: 테마 · 대륙 변형 · 자원 · 지면 · 시작 영토
// ── 맵: 9×9 영토(영토 1개 = 8×8칸). 3×3 영토씩 묶은 9개 구역마다 테마가 있다 ──
// 구역 배치 [bj][bi] (bi = i 방향, bj = j 방향). 가운데가 숲(시작).
export const THEME_LAYOUT = [ // v5.4 테마 6개: 9구역 중 6곳만 개척된다 (미리보기 배치)
  ['snow', 'highland', null],
  ['coast', 'forest', 'desert'],
  [null, 'farm', null],
];
// v6.7 대륙마다 같은 테마라도 새 자원과 새 마을 (n = 대륙 번호)
export const CONTINENT_THEMES = {
  2: {
    forest: { resources: { hardwood: 0.06 }, towns: [{ name: '참나무골', demand: { sleeper: 1.6, rail: 1.4, furniture: 1.5 } }, { name: '전나무역참', demand: { alloy: 1.5, machine: 1.4 } }] },
    farm: { resources: { hardwood: 0.02 }, towns: [{ name: '보리언덕', demand: { rail: 1.5, bread: 1.4 } }, { name: '목동골', demand: { sleeper: 1.5, cloth: 1.4 } }] },
    coast: { resources: { ironsand: 0.07 }, towns: [{ name: '남쪽항', demand: { alloy: 1.6, boat: 1.5, steel: 1.4 } }, { name: '갈매기곶', demand: { rail: 1.5, canned: 1.4 } }, { name: '물안개나루', demand: { sleeper: 1.5, girder: 1.5 } }] },
    highland: { resources: { manganese: 0.05 }, towns: [{ name: '용광로마을', demand: { coke: 1.4, pigiron: 1.4, rail: 1.6 } }, { name: '쇳물골', demand: { alloy: 1.7, sleeper: 1.4 } }] },
    desert: { resources: { ironsand: 0.05, manganese: 0.02 }, towns: [{ name: '붉은모래', demand: { rail: 1.6, lamp: 1.4 } }, { name: '검은샘', demand: { alloy: 1.5, girder: 1.5 } }] },
    snow: { resources: { manganese: 0.03, hardwood: 0.02 }, towns: [{ name: '서릿재', demand: { sleeper: 1.6, coat: 1.5 } }] },
  },
  // v7.3 유전 대륙 (화학 시대): 고무나무 · 인광석, 마을은 화학 시대 화물을 좋아함
  3: {
    forest: { resources: { latex: 0.07 }, towns: [{ name: '고무나무골', demand: { tire: 1.6, rubber: 1.4 } }, { name: '수액마을', demand: { paving: 1.5, plastic: 1.4 } }] },
    farm: { resources: { phosphate: 0.03, latex: 0.02 }, towns: [{ name: '비료들', demand: { fertilizer: 1.7, bread: 1.4 } }, { name: '푸른이랑', demand: { tire: 1.5, fertilizer: 1.4 } }] },
    coast: { resources: { latex: 0.04 }, towns: [{ name: '기름부두', demand: { fuel: 1.6, tire: 1.5 } }, { name: '등유곶', demand: { paving: 1.5, plastic: 1.5 } }, { name: '소금늪나루', demand: { fertilizer: 1.5, rubber: 1.4 } }] },
    highland: { resources: { phosphate: 0.06 }, towns: [{ name: '인광산마을', demand: { fertilizer: 1.5, tire: 1.5 } }, { name: '황산골', demand: { acid: 1.4, paving: 1.6 } }] },
    desert: { resources: { oil: 0.03, phosphate: 0.03 }, towns: [{ name: '검은황금', demand: { naphtha: 1.5, tire: 1.6 } }, { name: '정유탑마을', demand: { paving: 1.6, fuel: 1.5 } }] },
    snow: { resources: { phosphate: 0.03 }, towns: [{ name: '얼음유전', demand: { tire: 1.6, fuel: 1.4 } }] },
  },
  // v7.4 수력 대륙 (전기 시대): 구리광석 · 석영, 마을은 전기 시대 화물을 좋아함
  4: {
    forest: { resources: { quartz: 0.03 }, towns: [{ name: '전나무발전소', demand: { telekit: 1.6, bulb: 1.4 } }, { name: '등불숲', demand: { bulb: 1.7, furniture: 1.4 } }] },
    farm: { resources: { copperore: 0.02 }, towns: [{ name: '풍차언덕', demand: { generator: 1.5, fertilizer: 1.4 } }, { name: '밝은들', demand: { bulb: 1.6, bread: 1.4 } }] },
    coast: { resources: { copperore: 0.04, quartz: 0.03 }, towns: [{ name: '댐아래', demand: { generator: 1.7, wire: 1.4 } }, { name: '물레방아골', demand: { telekit: 1.5, tire: 1.4 } }, { name: '수문나루', demand: { bulb: 1.5, insulator: 1.4 } }] },
    highland: { resources: { copperore: 0.07 }, towns: [{ name: '구리고개', demand: { copper: 1.4, generator: 1.6 } }, { name: '송전탑마을', demand: { wire: 1.5, telekit: 1.6 } }] },
    desert: { resources: { quartz: 0.05, copperore: 0.03 }, towns: [{ name: '유리사막', demand: { bulb: 1.6, glass: 1.4 } }, { name: '번개바위', demand: { generator: 1.5, paving: 1.4 } }] },
    snow: { resources: { quartz: 0.04 }, towns: [{ name: '얼음댐', demand: { generator: 1.6, coat: 1.4 } }] },
  },
  // v7.5 공업 대륙 (기계 시대): 니켈광석 · 보크사이트, 마을은 기계 시대 화물을 좋아함
  5: {
    forest: { resources: { bauxite: 0.03 }, towns: [{ name: '톱니숲', demand: { machinetool: 1.6, furniture: 1.4 } }, { name: '굴뚝골', demand: { engine: 1.5, bulb: 1.4 } }] },
    farm: { resources: { bauxite: 0.03 }, towns: [{ name: '트랙터벌', demand: { tractor: 1.8, fertilizer: 1.4 } }, { name: '기계밭', demand: { motor: 1.5, tractor: 1.5 } }] },
    coast: { resources: { bauxite: 0.04 }, towns: [{ name: '조선소항', demand: { engine: 1.7, boat: 1.5 } }, { name: '기중기곶', demand: { machinetool: 1.5, generator: 1.4 } }, { name: '부두공단', demand: { bearing: 1.5, tractor: 1.4 } }] },
    highland: { resources: { nickelore: 0.07 }, towns: [{ name: '니켈고원', demand: { nickel: 1.4, machinetool: 1.6 } }, { name: '선반마을', demand: { bearing: 1.5, engine: 1.5 } }] },
    desert: { resources: { bauxite: 0.05, nickelore: 0.02 }, towns: [{ name: '붉은흙공단', demand: { aluminium: 1.5, engine: 1.5 } }, { name: '모래엔진', demand: { tractor: 1.6, motor: 1.4 } }] },
    snow: { resources: { nickelore: 0.04 }, towns: [{ name: '설원공장', demand: { machinetool: 1.6, coat: 1.4 } }] },
  },
  // v7.6 항만 대륙 (컨테이너 시대): 아연광석 · 주석광석, 마을은 컨테이너 시대 화물을 좋아함
  6: {
    forest: { resources: { tinore: 0.03 }, towns: [{ name: '목재부두', demand: { container: 1.6, furniture: 1.4 } }, { name: '숲길화물역', demand: { appliance: 1.5, crane: 1.4 } }] },
    farm: { resources: { zincore: 0.02, tinore: 0.02 }, towns: [{ name: '곡물터미널', demand: { container: 1.7, tractor: 1.4 } }, { name: '내륙기지', demand: { crane: 1.5, appliance: 1.4 } }] },
    coast: { resources: { tinore: 0.05, zincore: 0.02 }, towns: [{ name: '컨테이너항', demand: { crane: 1.8, container: 1.5 } }, { name: '갠트리부두', demand: { crane: 1.5, galvanized: 1.4 } }, { name: '수출항', demand: { appliance: 1.6, container: 1.4 } }] },
    highland: { resources: { zincore: 0.07 }, towns: [{ name: '아연고개', demand: { zinc: 1.4, crane: 1.6 } }, { name: '도금골', demand: { galvanized: 1.5, container: 1.5 } }] },
    desert: { resources: { zincore: 0.04, tinore: 0.02 }, towns: [{ name: '사막환적역', demand: { container: 1.6, engine: 1.4 } }, { name: '오아시스항', demand: { appliance: 1.6, tin: 1.4 } }] },
    snow: { resources: { zincore: 0.04 }, towns: [{ name: '얼음항구', demand: { crane: 1.6, coat: 1.4 } }] },
  },
};
export function themeFor(theme, continent) { const v = (CONTINENT_THEMES[continent] || {})[theme]; const t = THEMES[theme]; return v ? { ...t, towns: v.towns, gen: { ...t.gen, resources: { ...t.gen.resources, ...v.resources } } } : t; }

// 예전 저장의 테마 → 합쳐진 테마
export const THEME_ALIAS = { marsh: 'coast', volcano: 'highland', oilfield: 'desert' };

// 자원 칸. future = 지형만 먼저 깔고 생산 건물은 다음 단계에 추가
export const RESOURCES = {
  ore: { name: '광석' }, wood: { name: '목재' }, manganese: { name: '망간' }, ironsand: { name: '사철' }, hardwood: { name: '참나무' },
  latex: { name: '고무나무' }, phosphate: { name: '인광석' }, copperore: { name: '구리광석' }, quartz: { name: '석영' }, nickelore: { name: '니켈광석' }, bauxite: { name: '보크사이트' }, zincore: { name: '아연광석' }, tinore: { name: '주석광석' },
  fish: { name: '물고기', onWater: true }, wheat: { name: '밀' }, coal: { name: '석탄' }, sand: { name: '모래' },
  fur: { name: '모피' }, reed: { name: '갈대' }, sulfur: { name: '유황' }, oil: { name: '석유' },
  salt: { name: '소금' }, wool: { name: '양' }, limestone: { name: '석회석' }, dates: { name: '대추야자' },
  ice: { name: '얼음' }, clay: { name: '점토' }, obsidian: { name: '흑요석' }, gas: { name: '천연가스' },
};

// 지면 종류: land 외에는 선로·건물 불가
export const GROUNDS = {
  // clearCost: 예전 지형 정리 값(v6.7 폐지, 막힌 땅 판별에만 씀). pass: 지형 통과 연구
  // pass: 연구로 해금하면 그 지형 위로 선로를 깔 수 있다 (칸마다 추가 비용 cost, 철거하면 환불). style = 그림
  land: { name: '땅' },
  water: { name: '물', clearCost: 160, clearVerb: '메우기', pass: { name: '철교', cost: 30, style: 'bridge' } },
  rock: { name: '바위산', clearCost: 90, clearVerb: '깎아내기', pass: { name: '터널', cost: 24, style: 'tunnel' } },
  dense: { name: '울창한 숲', clearCost: 40, clearVerb: '벌채', pass: { name: '벌채 선로', cost: 6, style: 'cut' } },
  lava: { name: '용암', clearCost: 220, clearVerb: '식혀 메우기', pass: { name: '내열 교량', cost: 45, style: 'steel' } },
  dune: { name: '모래 언덕', clearCost: 50, clearVerb: '고르기', pass: { name: '모래막이 선로', cost: 8, style: 'fence' } },
  tar: { name: '타르 웅덩이', clearCost: 110, clearVerb: '메우기', pass: { name: '나무 받침 선로', cost: 16, style: 'trestle' } },
};

// 테마: 땅 색 2가지(바둑판 무늬), 물 색, 생성 규칙(gen)과 마을 이름·선호 화물
export const THEMES = {
  forest: { name: '숲', land: ['#7F9461', '#86996A'], water: '#7FA3AE', obstacle: 'dense', scenery: 'pine',
    gen: { obstacle: 0.74, resources: { wood: 0.07, ore: 0.025 } },
    towns: [{ name: '숲속마을', demand: { furniture: 1.6, paper: 1.5, book: 1.8, lamp: 1.6 } }, { name: '솔밭마을', demand: { machine: 1.4, canned: 1.5, housekit: 1.8, toy: 1.6 } }] },
  // v5.4 바다·해안 + 호수·습지 → 물가: 바깥은 바다, 안쪽은 늪·호수
  coast: { name: '바다·호수', land: ['#C9BC92', '#BFB287'], water: '#5F8EA0', sea: true, ponds: true,
    gen: { obstacle: 0.8, resources: { fish: 0.13, salt: 0.045, reed: 0.05, clay: 0.04, wood: 0.015 } },
    towns: [{ name: '항구마을', demand: { machine: 1.5, fuel: 1.8, steel: 1.4, boat: 1.6, bread: 1.5 } }, { name: '등대마을', demand: { furniture: 1.5, glass: 1.6, lamp: 2, cloth: 1.5 } },
      { name: '호숫가마을', style: 'marsh', demand: { furniture: 2, steel: 1.5, jewelry: 1.8, boat: 1.5 } }] },
  farm: { name: '평원·농장', land: ['#A3AE6C', '#B3B676'], water: '#7FA3AE', obstacle: 'dense',
    gen: { obstacle: 0.84, resources: { wheat: 0.07, wool: 0.05, wood: 0.015 } },
    towns: [{ name: '들판마을', demand: { machine: 1.5, fuel: 1.5, car: 1.8, housekit: 1.6 } }, { name: '풍차마을', demand: { plank: 1.4, refinedsalt: 1.5, book: 1.6, toy: 1.6 } }] },
  // v5.4 광산 고원 + 화산 지대 → 광산·화산: 바위산 사이 용암 지대
  highland: { name: '광산·화산', land: ['#A89A80', '#B1A38A'], water: '#7FA3AE', obstacle: 'rock',
    gen: { obstacle: 0.7, resources: { ore: 0.045, coal: 0.045, limestone: 0.04, sulfur: 0.04, obsidian: 0.035 } },
    towns: [{ name: '광부마을', demand: { machine: 2, canned: 1.8, gunpowder: 2, bread: 1.6, lamp: 1.6 } },
      { name: '온천마을', style: 'volcano', demand: { machine: 1.6, coat: 1.6, ice: 1.8, sweets: 1.6, book: 1.5 } }] },
  // v5.4 사막 + 유전 지대 → 사막·유전: 모래 언덕과 타르 웅덩이
  desert: { name: '사막·유전', land: ['#D7C08E', '#CDB583'], water: '#6FA2A8', obstacle: 'dune', oasis: true,
    gen: { obstacle: 0.76, resources: { sand: 0.05, dates: 0.04, oil: 0.045, gas: 0.04 } },
    towns: [{ name: '오아시스마을', demand: { furniture: 1.6, ice: 2.2, frozenfish: 1.8, cloth: 1.6 } },
      { name: '유전마을', style: 'oilfield', demand: { machine: 1.8, steel: 1.8, locomotive: 1.6, girder: 1.5, toy: 1.5 } }] },
  snow: { name: '설산', land: ['#E4E6E0', '#D8DDD6'], water: '#9FBCC6', obstacle: 'rock', snowy: true, scenery: 'pine',
    gen: { obstacle: 0.79, resources: { fur: 0.05, ice: 0.05, ore: 0.02, wood: 0.02 } },
    towns: [{ name: '눈꽃마을', demand: { furniture: 2, canned: 2, fuel: 1.8, sweets: 2, bread: 1.6 } }] },
};

export const START_TERRITORY = { ti: 4, tj: 4 };

