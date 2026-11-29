// 게임 데이터의 단일 입구 (v6.9): 실제 정의는 core/data/ 에 주제별로 나뉘어 있다.
// 새 화물·건물·테마·시대는 해당 파일에 데이터만 추가하면 된다. 다른 모듈은 계속 이 파일에서 가져온다.
export * from './data/rules.js';
export * from './data/cargo.js';
export * from './data/buildings.js';
export * from './data/world.js';
export * from './data/eras.js';
export * from './data/routes.js';
export * from './data/tutorial.js';

// v7.8 밸런스 표 적용: 화물 값·건물 값은 tools/balance.mjs가 만든 data/balance.js에서 (원자재 값은 cargo.js 그대로)
import { CARGO as _CARGO } from './data/cargo.js';
import { BUILDINGS as _BUILDINGS } from './data/buildings.js';
import { PRICE, BUILD_COST } from './data/balance.js';
for (const k in PRICE) if (_CARGO[k]) _CARGO[k].price = PRICE[k];
for (const t in BUILD_COST) if (_BUILDINGS[t]) _BUILDINGS[t].cost = BUILD_COST[t];
