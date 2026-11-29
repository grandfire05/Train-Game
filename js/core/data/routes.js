// 저장소 · 시간표 정거장 규칙
// 저장소에서 노선별·화물별 처리
export const DEPOT_MODES = { store: '넣기', take: '꺼내기', pass: '통과' };
// v5.3 열차 시간표: 노선마다 정거장(건물)별로 할 일 하나 + (마을·저장소는) 화물 고르기. 첫 값이 기본
export const STOP_MODES = {
  producer: { load: '싣기', skip: '건너뛰기' },
  processor: { both: '내리고 싣기', drop: '내리기만', load: '싣기만', skip: '건너뛰기' },
  city: { sell: '팔기', skip: '건너뛰기' },
  depot: DEPOT_MODES,
};
export const STOP_FILTER = { city: true, depot: true };
export const STOP_KIND_LABEL = { producer: '생산', processor: '가공·제작', city: '마을', depot: '저장소' };

