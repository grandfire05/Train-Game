// 테마 가공·제작 건물 그림 (v2.1). 공통 골격(벽 재질·지붕 모양·높이·굴뚝) + 건물마다 다른 상징 소품 + 생산품 간판.
// 골격은 WORKS 데이터로, 소품은 PROPS 함수로 정의한다. 새 건물은 WORKS 항목 하나 추가.
import { PALETTE, CARGO, BUILDINGS } from '../core/config.js';
import { shade } from '../core/util.js';

const WK_INK = PALETTE.ink;

// 앞쪽 모서리 간판: 생산품 색 바탕 + 생산품 이름 첫 글자
function wkSign(F, pen, output) {
  const p = F.P(0.9, 0.92, 0), top = [p[0], p[1] - 20];
  pen.line(p, top, 1.8, '#5A4636');
  const c = pen.ctx, col = CARGO[output].color;
  c.beginPath(); c.roundRect(top[0] - 8, top[1] - 11, 16, 12, 2.5); c.fillStyle = PALETTE.cream; c.fill(); c.lineWidth = 1.5; c.strokeStyle = WK_INK; c.stroke();
  c.fillStyle = col; c.fillRect(top[0] - 6, top[1] - 9, 3, 8);
  c.font = '9px Jua, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = WK_INK;
  c.fillText(CARGO[output].name[0], top[0] + 1.5, top[1] - 4.6);
}

// 지붕 모양
const ROOFS = {
  gable: (F, s) => F.roof(0.05, 0.95 - s.short, 0.1, 0.81, s.h, s.rh || 9, s.roof, s.wall),
  saw: (F, s) => F.sawtooth(0.06, 0.94 - s.short, 0.13, 0.78, s.h, 3, 8, s.roof),
  flat: (F, s) => F.box(0.05, 0.95 - s.short, 0.1, 0.81, s.h, s.h + 3, shade(s.wall, -0.12), s.roof),
  hip: (F, s) => F.pyramid(0.05, 0.95 - s.short, 0.1, 0.81, s.h, s.rh || 12, s.roof),
};

const PROPS = {
  fishRack(F, pen) { const a = F.P(0.62, 0.92, 0), b = F.P(0.82, 0.92, 0); pen.line(a, [a[0], a[1] - 18], 1.8, '#5A4636'); pen.line(b, [b[0], b[1] - 18], 1.8, '#5A4636'); pen.line([a[0], a[1] - 17], [b[0], b[1] - 17], 1.4, '#5A4636');
    for (let k = 1; k < 4; k++) { const x = a[0] + (b[0] - a[0]) * k / 4, y = a[1] + (b[1] - a[1]) * k / 4 - 16; pen.poly([[x - 2, y], [x + 2, y], [x + 1, y + 8], [x - 1, y + 8]], '#B8885A', 1); } },
  saltPile(F, pen) { const p = F.P(0.7, 0.92, 0); pen.poly([[p[0] - 11, p[1]], [p[0], p[1] - 14], [p[0] + 11, p[1]]], '#FAFAF6', 1.5); pen.poly([[p[0], p[1] - 14], [p[0] + 11, p[1]], [p[0] + 2, p[1]]], '#DCDCD4', 0); },
  hull(F, pen) { pen.poly([F.P(0.2, 0.92, 4), F.P(0.7, 0.92, 4), F.P(0.62, 0.98, 12), F.P(0.26, 0.98, 12)].reverse(), '#5E8A9A', 1.5);
    pen.poly([F.P(0.2, 0.92, 4), F.P(0.7, 0.92, 4), F.P(0.66, 0.92, 13), F.P(0.24, 0.92, 13)], '#8A6648', 1.4);
    const m = F.P(0.45, 0.92, 13); pen.line(m, [m[0], m[1] - 22], 1.8, '#5A4636'); },
  spools(F, pen) { for (const [u, h] of [[0.6, 0], [0.72, 0], [0.66, 7]]) { const p = F.P(u, 0.92, h); pen.circle(p[0], p[1] - 4, 4, '#E8D8C0', 1.3); pen.circle(p[0], p[1] - 4, 1.4, '#8A6648', 0); } },
  oven(F, pen, b, time) { F.box(0.62, 0.78, 0.82, 0.96, 0, 26, '#A8503A', '#8A3E2C'); const t = F.P(0.7, 0.89, 26); pen.smoke(t[0], t[1] - 4, b.anchor.i * 0.31, time);
    const o = F.P(0.7, 0.96, 6); pen.circle(o[0], o[1] - 2, 3.5, '#F0A040', 1.2); },
  bolts(F, pen) { for (const [u, col] of [[0.58, '#C86A6A'], [0.68, '#6A86C8'], [0.78, '#D8B85A']]) { const p = F.P(u, 0.94, 0); pen.poly([[p[0] - 4, p[1]], [p[0] + 4, p[1]], [p[0] + 4, p[1] - 12], [p[0] - 4, p[1] - 12]], col, 1.2); } },
  silos(F, pen) { for (const u of [0.66, 0.8]) { F.box(u - 0.05, u + 0.05, 0.84, 0.94, 0, 34, '#B8B4AC', '#D0CCC4'); F.pyramid(u - 0.05, u + 0.05, 0.84, 0.94, 34, 6, '#8A8478'); } },
  locomotive(F, pen) { F.box(0.2, 0.5, 0.88, 0.97, 0, 9, '#2F2D33', '#4A474F'); F.box(0.2, 0.3, 0.88, 0.97, 9, 15, '#2F2D33', '#3E3C44'); F.box(0.42, 0.46, 0.91, 0.94, 9, 16, '#2F2D33', '#C99A4A');
    for (const u of [0.26, 0.36, 0.46]) { const p = F.P(u, 0.97, 2); pen.circle(p[0], p[1], 2.6, '#B8402E', 1.2); } },
  girders(F, pen) { for (const [h, o] of [[0, 0], [4, 0.04], [8, 0]]) { pen.line(F.P(0.5 + o, 0.94, h + 2), F.P(0.86 + o, 0.94, h + 2), 4.4, WK_INK); pen.line(F.P(0.5 + o, 0.94, h + 2), F.P(0.86 + o, 0.94, h + 2), 2.6, '#7A8A96'); } },
  dateRacks(F, pen) { for (const u of [0.6, 0.78]) { const p = F.P(u, 0.92, 0); pen.poly([[p[0] - 7, p[1] - 6], [p[0] + 7, p[1] - 6], [p[0] + 7, p[1] - 4], [p[0] - 7, p[1] - 4]], '#B08A56', 1.1);
    for (const dx of [-4, 0, 4]) pen.circle(p[0] + dx, p[1] - 7.5, 1.8, '#7A4428', 0.7); pen.line([p[0] - 6, p[1] - 4], [p[0] - 6, p[1]], 1.2, '#5A4636'); pen.line([p[0] + 6, p[1] - 4], [p[0] + 6, p[1]], 1.2, '#5A4636'); } },
  lamps(F, pen) { for (const u of [0.25, 0.45, 0.65]) { const p = F.P(u, 0.8, 12); pen.line(p, [p[0], p[1] + 4], 1); pen.circle(p[0], p[1] + 7, 3.4, '#F3D98A', 1.2); } },
  awning(F, pen) { for (let k = 0; k < 5; k++) { const a = 0.12 + k * 0.13; pen.poly([F.P(a, 0.78, 12), F.P(a + 0.13, 0.78, 12), F.P(a + 0.13, 0.9, 8), F.P(a, 0.9, 8)], k % 2 ? '#F4EEE2' : '#D88A9A', 1.1); } },
  vats(F, pen) { for (const u of [0.6, 0.76]) { const p = F.P(u, 0.92, 0), c = pen.ctx; c.beginPath(); c.ellipse(p[0], p[1] - 6, 6, 3, 0, 0, Math.PI * 2); c.fillStyle = '#6E4E3A'; c.fill(); c.lineWidth = 1.3; c.strokeStyle = WK_INK; c.stroke();
    pen.poly([[p[0] - 6, p[1] - 6], [p[0] - 6, p[1]], [p[0] + 6, p[1]], [p[0] + 6, p[1] - 6]], '#8A6648', 1.2); } },
  frost(F, pen) { for (const u of [0.3, 0.55]) { const p = F.P(u, 0.78, 16); pen.poly([[p[0] - 4, p[1]], [p[0] + 4, p[1]], [p[0] + 4, p[1] - 4], [p[0] - 4, p[1] - 4]], '#8A98A6', 1); }
    for (const [u, h] of [[0.2, 6], [0.5, 9], [0.7, 4]]) { const p = F.P(u, 0.78, h); pen.line([p[0] - 2, p[1]], [p[0] + 2, p[1]], 1, '#FFFFFF'); pen.line([p[0], p[1] - 2], [p[0], p[1] + 2], 1, '#FFFFFF'); } },
  sled(F, pen) { const a = F.P(0.56, 0.96, 0), b = F.P(0.84, 0.96, 0); pen.line([a[0] - 3, a[1] - 3], [b[0] + 3, b[1] - 1], 2, '#5A4636');
    pen.poly([[a[0], a[1] - 5], [b[0], b[1] - 5], [b[0], b[1] - 9], [a[0], a[1] - 9]], '#B8402E', 1.3); },
  beehive(F, pen, b, time) { const p = F.P(0.72, 0.9, 0), c = pen.ctx; c.beginPath(); c.ellipse(p[0], p[1] - 2, 13, 13, 0, Math.PI, 0); c.lineTo(p[0] + 13, p[1] + 2); c.lineTo(p[0] - 13, p[1] + 2); c.closePath();
    c.fillStyle = '#B8583E'; c.fill(); c.lineWidth = 1.6; c.strokeStyle = WK_INK; c.stroke(); pen.circle(p[0], p[1] - 2, 3, '#F0A040', 1); pen.smoke(p[0], p[1] - 16, b.anchor.j * 0.29, time); },
  brickStack(F, pen) { for (const [u, h] of [[0.2, 0], [0.32, 0], [0.26, 5]]) F.box(u, u + 0.1, 0.88, 0.96, h, h + 5, '#B8583E', '#D07A5E'); },
  books(F, pen) { for (const [u, col] of [[0.6, '#5E3A6E'], [0.66, '#3E6A8A'], [0.72, '#B8402E']]) { const p = F.P(u, 0.94, 0); pen.poly([[p[0] - 2.4, p[1]], [p[0] + 2.4, p[1]], [p[0] + 2.4, p[1] - 10], [p[0] - 2.4, p[1] - 10]], col, 1); } },
  materials(F, pen) { for (const [u, h] of [[0.56, 0], [0.66, 0], [0.61, 5]]) F.box(u, u + 0.09, 0.88, 0.96, h, h + 5, '#B8583E', '#D07A5E'); for (const h of [0, 3, 6]) F.box(0.74, 0.92, 0.9, 0.96, h, h + 3, '#C9A26A', '#E0B870'); },
  acidTanks(F, pen) { for (const [u, h] of [[0.64, 24], [0.8, 18]]) { F.box(u - 0.06, u + 0.06, 0.82, 0.94, 0, h, '#C8C0A0', '#E2C94A'); pen.line(F.P(u - 0.06, 0.94, h * 0.5), F.P(u + 0.06, 0.94, h * 0.5), 1.6, '#B8402E'); } },
  grinder(F, pen, b, time) { const p = F.P(0.72, 0.92, 10), a = time * 2 + b.anchor.i; pen.circle(p[0], p[1], 8, '#8A8478', 1.6); pen.line([p[0] + Math.cos(a) * 8, p[1] + Math.sin(a) * 8], [p[0] - Math.cos(a) * 8, p[1] - Math.sin(a) * 8], 1.2, '#5E5A56');
    pen.line(F.P(0.66, 0.92, 0), [p[0] - 4, p[1] + 6], 2, '#5A4636'); pen.line(F.P(0.78, 0.92, 0), [p[0] + 4, p[1] + 6], 2, '#5A4636'); },
  gem(F, pen) { const p = F.P(0.3, 0.78, 22); pen.poly([[p[0] - 6, p[1]], [p[0] - 3, p[1] - 4], [p[0] + 3, p[1] - 4], [p[0] + 6, p[1]], [p[0], p[1] + 7]], '#9A7ACA', 1.3); pen.line([p[0] - 6, p[1]], [p[0] + 6, p[1]], 0.9, 'rgba(255,255,255,.6)'); },
  chemTower(F, pen, b, time) { F.box(0.62, 0.7, 0.82, 0.9, 0, 40, '#D0CCC4', '#E6E2DA'); for (let k = 1; k < 5; k++) pen.line(F.P(0.62, 0.9, k * 8), F.P(0.7, 0.9, k * 8), 1, 'rgba(46,36,29,.4)');
    const p = F.P(0.8, 0.92, 0); pen.circle(p[0], p[1] - 9, 8, '#E8A0A0', 1.6); const t = F.P(0.66, 0.86, 40); pen.smoke(t[0], t[1] - 4, b.anchor.j * 0.41, time); },
  car(F, pen) { F.box(0.2, 0.52, 0.88, 0.97, 2, 8, '#C8402E', '#D8604E'); F.box(0.28, 0.44, 0.89, 0.96, 8, 13, '#C8402E', '#9FB2C2');
    for (const u of [0.26, 0.46]) { const p = F.P(u, 0.97, 2); pen.circle(p[0], p[1], 2.8, '#2F2D33', 1.1); } },
  toys(F, pen) { const p = F.P(0.7, 0.92, 0); pen.poly([[p[0] - 7, p[1] - 4], [p[0], p[1] - 12], [p[0] + 7, p[1] - 4], [p[0], p[1] + 2]], '#E8B040', 1.3); pen.poly([[p[0] - 7, p[1] - 4], [p[0], p[1] - 12], [p[0], p[1] + 2]], '#C8402E', 1.3);
    const q = F.P(0.6, 0.86, 0); pen.line(q, [q[0] - 2, q[1] - 22], 0.9); pen.circle(q[0] - 2, q[1] - 26, 4.5, '#6A9AC8', 1.2); },
};

// 건물별 골격: 벽색·윗면·지붕(형태·색)·높이·짧게(오른쪽 비움 — 소품 자리)·굴뚝·소품
export const WORKS = {
  smokehouse: { wall: '#7A5236', roof: '#3A3836', shape: 'gable', h: 12, short: 0.32, chimney: '#5A4636', prop: 'fishRack' },
  saltworks: { wall: '#EEE8DC', roof: '#C8DCE0', shape: 'flat', h: 11, short: 0.34, prop: 'saltPile' },
  shipyard: { wall: '#8A6648', roof: '#5E6E7E', shape: 'gable', h: 20, rh: 12, short: 0.04, prop: 'hull' },
  spinnery: { wall: '#B8735A', roof: '#5E6E7E', shape: 'saw', h: 14, short: 0.34, prop: 'spools' },
  bakery: { wall: '#EADCC0', roof: '#B8402E', shape: 'gable', h: 13, short: 0.34, prop: 'oven' },
  weavery: { wall: '#A85A48', roof: '#4E5E6E', shape: 'saw', h: 18, short: 0.34, prop: 'bolts' },
  cementworks: { wall: '#A8A49C', roof: '#7A766E', shape: 'flat', h: 14, short: 0.36, prop: 'silos' },
  locoworks: { wall: '#6E5A4E', roof: '#3E4650', shape: 'saw', h: 22, short: 0.02, chimney: '#3A3836', prop: 'locomotive' },
  girderworks: { wall: '#7A8A96', roof: '#4E5A66', shape: 'gable', h: 16, short: 0.34, prop: 'girders' },
  dryer: { wall: '#E2C99A', roof: '#C8A070', shape: 'flat', h: 10, short: 0.34, prop: 'dateRacks' },
  lampworks: { wall: '#D4C08C', roof: '#3E6A8A', shape: 'gable', h: 13, short: 0.06, prop: 'lamps' },
  confectionery: { wall: '#F0E0D0', roof: '#C86A8A', shape: 'hip', h: 13, rh: 10, short: 0.06, prop: 'awning' },
  tannery: { wall: '#8A6648', roof: '#4E3A2E', shape: 'gable', h: 12, short: 0.34, prop: 'vats' },
  coldstore: { wall: '#E4EEF0', roof: '#9FB2C2', shape: 'flat', h: 16, short: 0.06, prop: 'frost' },
  sledworks: { wall: '#7A5236', roof: '#4E5E4E', shape: 'gable', h: 12, rh: 13, short: 0.3, prop: 'sled' },
  brickworks: { wall: '#A86A48', roof: '#6E4E3A', shape: 'gable', h: 11, short: 0.38, prop: 'beehive' },
  printshop: { wall: '#C4B8A4', roof: '#5E3A6E', shape: 'hip', h: 18, rh: 9, short: 0.32, prop: 'books' },
  builder: { wall: '#C89A6A', roof: '#6E5A46', shape: 'gable', h: 12, short: 0.36, prop: 'materials' },
  acidworks: { wall: '#8A8478', roof: '#5E5A56', shape: 'flat', h: 12, short: 0.38, prop: 'acidTanks' },
  polisher: { wall: '#6E625A', roof: '#46405A', shape: 'gable', h: 12, short: 0.36, prop: 'grinder' },
  jeweler: { wall: '#E8E0EE', roof: '#6E4E8A', shape: 'hip', h: 15, rh: 11, short: 0.06, prop: 'gem' },
  chemworks: { wall: '#B8B0A0', roof: '#7A766E', shape: 'flat', h: 12, short: 0.4, prop: 'chemTower' },
  autoworks: { wall: '#9AA6B0', roof: '#4E5A66', shape: 'saw', h: 18, short: 0.02, prop: 'car' },
  cokeoven: { wall: '#6E4A3A', roof: '#3A3634', shape: 'flat', h: 12, short: 0.36, chimney: '#3A3634', prop: 'beehive' },
  blastfurnace: { wall: '#5E5A56', roof: '#3E3A36', shape: 'flat', h: 26, short: 0.3, chimney: '#3A3836', prop: 'silos' },
  railmill: { wall: '#7A8A96', roof: '#3E4650', shape: 'saw', h: 16, short: 0.34, chimney: '#3A3836', prop: 'girders' },
  sleeperworks: { wall: '#7A5236', roof: '#3A3634', shape: 'gable', h: 12, short: 0.36, prop: 'materials' },
  alloyworks: { wall: '#7A6A86', roof: '#3E3A4A', shape: 'saw', h: 18, short: 0.3, chimney: '#3A3836', prop: 'silos' },
  toyworks: { wall: '#F0E6C8', roof: '#E8B040', shape: 'gable', h: 12, short: 0.34, prop: 'toys' },
  // v7.3 화학 시대
  cracker: { wall: '#8A8478', roof: '#4E4A46', shape: 'flat', h: 28, short: 0.3, chimney: '#3A3836', prop: 'chemTower' },
  asphaltworks: { wall: '#4A4644', roof: '#2A2826', shape: 'flat', h: 12, short: 0.36, chimney: '#2A2826', prop: 'acidTanks' },
  rubberworks: { wall: '#A89A7A', roof: '#3E3A36', shape: 'gable', h: 13, short: 0.36, prop: 'acidTanks' },
  fertworks: { wall: '#9AA07A', roof: '#5E6A46', shape: 'gable', h: 12, short: 0.36, prop: 'silos' },
  tireworks: { wall: '#6E6A66', roof: '#26241F', shape: 'saw', h: 16, short: 0.3, chimney: '#3A3836', prop: 'silos' },
  pavingworks: { wall: '#7A7672', roof: '#3E3A36', shape: 'saw', h: 14, short: 0.34, prop: 'materials' },
  // v7.4 전기 시대
  coppersmelter: { wall: '#8A5E46', roof: '#3E3A36', shape: 'flat', h: 22, short: 0.3, chimney: '#5E3A2E', prop: 'silos' },
  wireworks: { wall: '#C8946A', roof: '#5E4A3A', shape: 'saw', h: 14, short: 0.34, prop: 'materials' },
  porcelain: { wall: '#E8E2D6', roof: '#6E5A4A', shape: 'gable', h: 12, short: 0.36, chimney: '#6E5A4A', prop: 'beehive' },
  genworks: { wall: '#6A7E8A', roof: '#3A4650', shape: 'saw', h: 18, short: 0.3, chimney: '#3A3836', prop: 'girders' },
  bulbworks: { wall: '#EEE4C8', roof: '#C8A43E', shape: 'hip', h: 14, rh: 9, short: 0.32, prop: 'acidTanks' },
  telekitworks: { wall: '#8A6A4E', roof: '#4E3E30', shape: 'gable', h: 12, short: 0.36, prop: 'materials' },
  // v7.5 기계 시대
  nickelsmelter: { wall: '#6E7466', roof: '#3A3E36', shape: 'flat', h: 24, short: 0.3, chimney: '#3A3836', prop: 'silos' },
  aluminworks: { wall: '#C8CCD2', roof: '#5E646C', shape: 'flat', h: 16, short: 0.34, chimney: '#5E646C', prop: 'acidTanks' },
  bearingworks: { wall: '#8E949C', roof: '#3E444C', shape: 'saw', h: 14, short: 0.34, prop: 'materials' },
  motorworks: { wall: '#5A7A8A', roof: '#2E3E48', shape: 'saw', h: 16, short: 0.32, prop: 'girders' },
  engineworks: { wall: '#4A4E54', roof: '#26282C', shape: 'saw', h: 18, short: 0.3, chimney: '#3A3836', prop: 'car' },
  toolworks: { wall: '#6A7E6A', roof: '#34403A', shape: 'saw', h: 18, short: 0.3, prop: 'girders' },
  tractorworks: { wall: '#B8762E', roof: '#4E3A26', shape: 'saw', h: 18, short: 0.28, chimney: '#3A3836', prop: 'car' },
  // v7.6 컨테이너 시대
  zincsmelter: { wall: '#8A9AA6', roof: '#3E4A54', shape: 'flat', h: 22, short: 0.3, chimney: '#3A3836', prop: 'silos' },
  tinsmelter: { wall: '#6E6A66', roof: '#3A3634', shape: 'flat', h: 18, short: 0.32, chimney: '#3A3836', prop: 'beehive' },
  galvworks: { wall: '#9AAAB4', roof: '#4A5A66', shape: 'saw', h: 14, short: 0.34, prop: 'acidTanks' },
  containerworks: { wall: '#C8503E', roof: '#4A2E26', shape: 'saw', h: 18, short: 0.3, prop: 'materials' },
  craneworks: { wall: '#E0A830', roof: '#4E3A1E', shape: 'saw', h: 20, short: 0.28, prop: 'girders' },
  applianceworks: { wall: '#E8E6E0', roof: '#5E6A76', shape: 'hip', h: 16, rh: 9, short: 0.3, prop: 'car' },
};

// 골격 + 소품 + 간판으로 건물 하나 그리기
export function drawWorks(type, F, pen, subject, time) {
  const s = WORKS[type], b = subject.building || { anchor: subject.anchor }, prop = PROPS[s.prop];
  F.parts([
    [0.42, 0.44, () => {
      F.box(0.08, 0.92 - s.short, 0.13, 0.78, 0, s.h, s.wall, shade(s.wall, 0.15)); F.arch(Math.min(10, s.h - 2), shade(s.wall, -0.3));
      ROOFS[s.shape](F, s);
      if (s.chimney) { F.box(0.2, 0.28, 0.2, 0.28, s.h, s.h + 16, s.chimney, '#2F2D33'); const t = F.P(0.24, 0.24, s.h + 16); pen.smoke(t[0], t[1] - 4, b.anchor.i * 0.43, time); }
    }],
    [0.74, 0.9, () => prop(F, pen, b, time)],
    [0.92, 0.94, () => wkSign(F, pen, BUILDINGS[type].output)],
  ]);
}
