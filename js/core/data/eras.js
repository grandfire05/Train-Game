// 시대 · 날짜
// v6.0 시대: 시대마다 새 대륙이 열린다 (300시간 로드맵 — 기획/300시간_로드맵.md). 지금은 1시대만 구현
// 연도는 고정이 아니라 플레이 속도에 따라 흐른다 (1927년 1월 1일 = 1일차). 시대는 다음 시대 연구를 마치면 바뀐다
export const ERAS = [
  { n: 1, name: '증기 시대', continent: '첫 대륙', center: 'forest' },
  { n: 2, name: '강철 시대', continent: '광산 대륙', center: 'highland', gate: { research: ['t.long', 'p.shift', 'x.company'], projects: 80 } },
  { n: 3, name: '화학 시대', continent: '유전 대륙', center: 'desert', gate: { research: ['s.rail', 's.converter'], projects: 230, local: 185, deliver: { rail: 40, sleeper: 40 } } },
  { n: 4, name: '전기 시대', continent: '수력 대륙', center: 'coast', gate: { research: ['h.tire', 'h.asphalt'], projects: 350, local: 257, deliver: { tire: 40, paving: 40 } } },
  { n: 5, name: '기계 시대', continent: '공업 대륙', center: 'highland', gate: { research: ['e.gen', 'e.telegraph'], projects: 500, local: 275, deliver: { generator: 40, bulb: 40 } } },
  { n: 6, name: '컨테이너 시대', continent: '항만 대륙', center: 'coast', gate: { research: ['m.tractor', 'm.tool'], projects: 650, local: 269, deliver: { tractor: 40, machinetool: 40 } } },
  { n: 7, name: '정밀 시대', continent: '도시 대륙', center: 'forest', gate: { research: ['k.portcrane', 'k.appliance'], projects: 800, local: 150, deliver: { container: 40, appliance: 40 } } },
  { n: 8, name: '대륙 시대', continent: '모든 대륙', center: 'snow' },
];
export const START_DATE = Date.UTC(1927, 0, 1);
// 게임 N일차 → { y, m, d } (실제 달력, 윤년 포함)
export function gameDate(day) { const t = new Date(START_DATE + (day - 1) * 86400000); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() }; }
export const dateText = day => { const g = gameDate(day); return `${g.y}년 ${g.m}월 ${g.d}일`; };

