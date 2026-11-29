// 마을 그림. 테마마다 양식이 다르고(TOWN_STYLES), 같은 테마 안에서는 마을 이름으로 정한 변형
// (배치 방향 + 색 묶음)이 달라 마을마다 모습이 다르다. 2×2 전체를 쓰는 하나의 마을 덩어리.
import { PALETTE } from '../core/config.js';
import { shade } from '../core/util.js';

const GLASS = '#3E4A52';

function hash(str) { let h = 7; for (const ch of str) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; }

// 마을 변형: axis(배치 방향 뒤집기) + 색 묶음 번호
export function townVariant(b) {
  const h = hash(b.name || 'town');
  return { axis: h % 2 ? 'j' : 'i', pal: Math.floor(h / 2) % 3, seed: h };
}

// 보이는 앞면 창문 줄 (v 고정 면 / u 고정 면)
export function winV(F, pen, u0, u1, v, h0, h1, n, col = GLASS) {
  const w = (u1 - u0) / n;
  for (let k = 0; k < n; k++) { const a = u0 + w * (k + 0.25), b = u0 + w * (k + 0.75); pen.poly([F.P(a, v, h0), F.P(b, v, h0), F.P(b, v, h1), F.P(a, v, h1)], col, 1.1); }
}
function winU(F, pen, u, v0, v1, h0, h1, n, col = GLASS) {
  const w = (v1 - v0) / n;
  for (let k = 0; k < n; k++) { const a = v0 + w * (k + 0.25), b = v0 + w * (k + 0.75); pen.poly([F.P(u, a, h0), F.P(u, b, h0), F.P(u, b, h1), F.P(u, a, h1)], col, 1.1); }
}
function plaza(F, pen, col, lines = 'rgba(46,36,29,.22)') {
  F.box(0.02, 0.98, 0.02, 0.98, 0, 2.5, shade(col, -0.15), col);
  for (let k = 1; k < 6; k++) { const t = 0.02 + k * 0.16; pen.line(F.P(t, 0.02, 2.5), F.P(t, 0.98, 2.5), 0.8, lines); pen.line(F.P(0.02, t, 2.5), F.P(0.98, t, 2.5), 0.8, lines); }
}
// 작은 집: 벽 + 박공지붕 + 앞 창문
function house(F, pen, u0, u1, v0, v1, h, wall, roof, rh = 9) {
  F.box(u0, u1, v0, v1, 2.5, h, wall);
  winV(F, pen, u0 + 0.02, u1 - 0.02, v1, 2.5 + (h - 2.5) * 0.3, 2.5 + (h - 2.5) * 0.7, Math.max(1, Math.round((u1 - u0) / 0.12)));
  F.roof(u0 - 0.03, u1 + 0.03, v0 - 0.03, v1 + 0.03, h, rh, roof, wall);
}
function flag(F, pen, u, v, h, col) {
  const top = F.P(u, v, h), tip = [top[0], top[1] - 16];
  pen.line(top, tip, 1.8); pen.poly([tip, [tip[0] + 12, tip[1] + 3], [tip[0], tip[1] + 7]], col, 1.4);
}
function palmTree(pen, p) {
  pen.line([p[0], p[1]], [p[0] + 3, p[1] - 22], 3, '#8A6648');
  for (const a of [-2.8, -2.1, -1.4, -0.7, -0.1]) pen.line([p[0] + 3, p[1] - 22], [p[0] + 3 + Math.cos(a) * 12, p[1] - 22 + Math.sin(a) * 6 + 5], 2.6, '#4E7B3E');
}

const PALS = {
  forest: [{ wall: '#E4D6B8', roof: '#9E5040', roof2: '#5E6E7E' }, { wall: '#EADCC0', roof: '#6E8250', roof2: '#8A5A44' }, { wall: '#DCCCAE', roof: '#5E6E7E', roof2: '#9E5040' }],
  coast: [{ wall: '#EEE8DC', roof: '#3E6A8A', roof2: '#C8402E' }, { wall: '#E4DCC8', roof: '#5E8A9A', roof2: '#3E6A8A' }, { wall: '#F0EAE0', roof: '#C8603E', roof2: '#3E6A8A' }],
  farm: [{ wall: '#E8DCC0', roof: '#C9A84E', roof2: '#A8503A' }, { wall: '#DCCFB0', roof: '#B8A060', roof2: '#6E8250' }, { wall: '#EADFC6', roof: '#A8503A', roof2: '#C9A84E' }],
  highland: [{ wall: '#A8A298', roof: '#4E5660', roof2: '#7A6C5A' }, { wall: '#B4AA9C', roof: '#5E5A56', roof2: '#8A5A44' }, { wall: '#9C978F', roof: '#3E4650', roof2: '#6E625A' }],
  desert: [{ wall: '#E2C99A', roof: '#C8603E', roof2: '#F0E6D2' }, { wall: '#EAD8B0', roof: '#3E8A8A', roof2: '#E2C99A' }, { wall: '#D8B888', roof: '#F0E6D2', roof2: '#C8603E' }],
  snow: [{ wall: '#8A5A44', roof: '#4E5E4E', roof2: '#9E5040' }, { wall: '#9A6A4E', roof: '#5E6E7E', roof2: '#6E4E3A' }, { wall: '#7A5236', roof: '#9E5040', roof2: '#4E5E4E' }],
  marsh: [{ wall: '#B8A27A', roof: '#9A8A50', roof2: '#6E8250' }, { wall: '#A8926A', roof: '#7A8A4E', roof2: '#9A8A50' }, { wall: '#C4AE84', roof: '#8A7A44', roof2: '#5E6E7E' }],
  volcano: [{ wall: '#E4D6B8', roof: '#4A4440', roof2: '#B8402E' }, { wall: '#DCCCAE', roof: '#5E3A2E', roof2: '#4A4440' }, { wall: '#EADCC0', roof: '#3E4650', roof2: '#9E5040' }],
  oilfield: [{ wall: '#B08A62', roof: '#6E5A46', roof2: '#C8603E' }, { wall: '#C49A6C', roof: '#5E5A56', roof2: '#8A3E2C' }, { wall: '#A07850', roof: '#7A6248', roof2: '#3E6A8A' }],
};

const TOWN_STYLES = {
  // 숲: 시계탑 있는 역사(驛舍)
  forest(F, pen, k) {
    const TRIM = '#B8A07A';
    F.parts([
      [0, 0, () => plaza(F, pen, '#C9BDA3')],
      [0.5, 0.3, () => { F.box(0.12, 0.88, 0.1, 0.5, 2.5, 26, k.wall); F.box(0.12, 0.88, 0.1, 0.5, 13, 15, TRIM);
        winV(F, pen, 0.14, 0.4, 0.5, 5, 11, 3); winV(F, pen, 0.6, 0.86, 0.5, 5, 11, 3); winV(F, pen, 0.14, 0.4, 0.5, 17, 23, 3); winV(F, pen, 0.6, 0.86, 0.5, 17, 23, 3);
        winU(F, pen, 0.88, 0.14, 0.46, 17, 23, 3); F.roof(0.09, 0.91, 0.07, 0.53, 26, 15, k.roof, '#D8C49C'); }],
      [0.5, 0.56, () => { F.box(0.4, 0.6, 0.44, 0.64, 2.5, 60, '#D8C49C'); F.box(0.38, 0.62, 0.42, 0.66, 44, 47, TRIM);
        const c = F.P(0.5, 0.64, 53); pen.circle(c[0] - 6, c[1] + 3, 5.5, '#F4EEE2', 1.6);
        winV(F, pen, 0.44, 0.56, 0.64, 26, 38, 1); F.pyramid(0.37, 0.63, 0.41, 0.67, 60, 22, k.roof2); flag(F, pen, 0.5, 0.54, 82, '#C8604E'); }],
      [0.17, 0.72, () => house(F, pen, 0.06, 0.3, 0.5, 0.9, 18, k.wall, k.roof, 12)],
      [0.5, 0.82, () => { for (const u of [0.34, 0.5, 0.66]) pen.line(F.P(u, 0.86, 2.5), F.P(u, 0.86, 13), 2.2); F.box(0.3, 0.7, 0.64, 0.9, 13, 16, '#6E7A55', '#8A9A6A'); }],
      [0.83, 0.72, () => house(F, pen, 0.7, 0.94, 0.5, 0.9, 18, k.wall, k.roof, 12)],
      [0.06, 0.96, () => { const p = F.P(0.06, 0.96, 2.5); pen.tree(p[0], p[1], 6, '#4E7B3E'); }],
    ]);
  },

  // 숲 통나무 마을: 2층 통나무 회관 + 오두막들 + 물탱크 + 장작더미 (시작 마을이 아닌 숲 마을)
  forestVillage(F, pen, k) {
    const logs = (u0, u1, v, h0, h1) => { for (let y = h0 + 3; y < h1; y += 3.4) pen.line(F.P(u0, v, y), F.P(u1, v, y), 0.9, 'rgba(46,36,29,.4)'); };
    F.parts([
      [0, 0, () => plaza(F, pen, '#A89C78', 'rgba(46,36,29,.2)')],
      [0.4, 0.3, () => { F.box(0.08, 0.72, 0.08, 0.5, 2.5, 26, '#8A6648', '#A88460'); logs(0.08, 0.72, 0.5, 2.5, 26);
        winV(F, pen, 0.12, 0.68, 0.5, 6, 12, 4, '#F3D98A'); winV(F, pen, 0.12, 0.68, 0.5, 16, 22, 4, '#F3D98A');
        F.roof(0.04, 0.76, 0.04, 0.54, 26, 16, k.roof, '#A88460');
        F.box(0.3, 0.5, 0.5, 0.6, 2.5, 4, '#6E5038'); for (const u of [0.32, 0.48]) pen.line(F.P(u, 0.6, 4), F.P(u, 0.6, 14), 1.8, '#5A4636'); F.box(0.28, 0.52, 0.5, 0.62, 14, 16, k.roof2); }],
      [0.86, 0.3, () => { for (const [u, v] of [[0.8, 0.4], [0.94, 0.4], [0.94, 0.2]]) pen.line(F.P(u, v, 2.5), F.P(u, v, 26), 2.2, '#5A4636');
        F.box(0.78, 0.96, 0.18, 0.42, 26, 38, '#8A6648', '#6E5038'); F.pyramid(0.77, 0.97, 0.17, 0.43, 38, 7, k.roof); }],
      [0.24, 0.78, () => { F.box(0.08, 0.4, 0.62, 0.92, 2.5, 13, '#8A6648', '#A88460'); logs(0.08, 0.4, 0.92, 2.5, 13); winV(F, pen, 0.12, 0.36, 0.92, 5, 10, 2, '#F3D98A'); F.roof(0.05, 0.43, 0.59, 0.95, 13, 11, k.roof2, '#A88460'); }],
      [0.72, 0.8, () => { F.box(0.56, 0.84, 0.66, 0.92, 2.5, 12, '#7A5236', '#A88460'); logs(0.56, 0.84, 0.92, 2.5, 12); F.roof(0.53, 0.87, 0.63, 0.95, 12, 10, k.roof, '#A88460'); }],
      [0.94, 0.9, () => { for (const [dx, dy] of [[0, 0], [7, 2], [3.5, -5]]) { const p = F.P(0.94, 0.9, 2.5); const c = pen.ctx; c.beginPath(); c.ellipse(p[0] + dx, p[1] + dy - 3, 3, 3, 0, 0, Math.PI * 2); c.fillStyle = '#D8B880'; c.fill(); c.lineWidth = 1.2; c.strokeStyle = PALETTE.ink; c.stroke(); } }],
    ]);
  },

  // 바다: 줄무늬 등대 + 부두 창고 + 크레인
  coast(F, pen, k) {
    F.parts([
      [0, 0, () => plaza(F, pen, '#B89A70', 'rgba(46,36,29,.3)')],
      [0.3, 0.3, () => { F.box(0.06, 0.56, 0.08, 0.46, 2.5, 20, k.wall); winV(F, pen, 0.1, 0.52, 0.46, 7, 14, 4);
        F.roof(0.03, 0.59, 0.05, 0.49, 20, 11, k.roof, k.wall); }],
      [0.82, 0.24, () => { // 등대
        for (let s = 0; s < 4; s++) F.box(0.74, 0.92, 0.12, 0.3, 2.5 + s * 14, 16.5 + s * 14, s % 2 ? '#EEE8DC' : '#C8402E');
        F.box(0.72, 0.94, 0.1, 0.32, 58.5, 61, '#3E4650'); F.box(0.76, 0.9, 0.14, 0.28, 61, 70, '#F3D98A', '#F8E8B0');
        F.pyramid(0.73, 0.93, 0.11, 0.31, 70, 10, '#3E4650'); }],
      [0.3, 0.74, () => { F.box(0.08, 0.5, 0.56, 0.92, 2.5, 13, '#9A7650', '#B08A62');
        for (const u of [0.14, 0.26, 0.38]) F.box(u, u + 0.08, 0.66, 0.78, 13, 19, u === 0.26 ? '#5E8A9A' : '#B8402E'); }],
      [0.76, 0.72, () => { house(F, pen, 0.62, 0.92, 0.52, 0.86, 17, k.wall, k.roof2, 10);
        const a = F.P(0.6, 0.94, 2.5), b = F.P(0.6, 0.94, 34), c = F.P(0.82, 0.98, 30);
        pen.line(a, b, 2.6, '#5A4636'); pen.line(b, c, 2, '#5A4636'); pen.line(c, [c[0], c[1] + 14], 1); }],
    ]);
  },

  // 평원: 큰 풍차 + 붉은 헛간 + 초가집 + 건초 더미
  farm(F, pen, k, time, b) {
    F.parts([
      [0, 0, () => plaza(F, pen, '#C9B784', 'rgba(110,96,40,.25)')],
      [0.3, 0.3, () => { F.box(0.06, 0.52, 0.08, 0.5, 2.5, 17, '#A8503A', '#8A3E2C'); F.roof(0.03, 0.55, 0.05, 0.53, 17, 13, k.roof2 === '#A8503A' ? '#6E4E3A' : k.roof2, '#C9B79A');
        const d = [F.P(0.2, 0.5, 2.5), F.P(0.38, 0.5, 2.5), F.P(0.38, 0.5, 13), F.P(0.2, 0.5, 13)]; pen.poly(d, '#EADFC6', 1.2); pen.line(d[0], d[2], 1, '#8A3E2C'); pen.line(d[1], d[3], 1, '#8A3E2C'); }],
      [0.78, 0.3, () => { // 풍차
        F.box(0.68, 0.9, 0.16, 0.38, 2.5, 44, k.wall); winV(F, pen, 0.74, 0.84, 0.38, 20, 30, 1); F.pyramid(0.66, 0.92, 0.14, 0.4, 44, 12, k.roof);
        const hub = F.P(0.79, 0.4, 40), a = Math.PI / 4; // 풍차 날개는 멈춰 있음 (X자)
        for (let n = 0; n < 4; n++) { const ang = a + n * Math.PI / 2, tip = [hub[0] + Math.cos(ang) * 30, hub[1] + Math.sin(ang) * 22];
          pen.line(hub, tip, 2.4, '#5A4636'); const side = [hub[0] + Math.cos(ang + 0.2) * 27, hub[1] + Math.sin(ang + 0.2) * 20];
          pen.poly([[(hub[0] + tip[0] * 2) / 3, (hub[1] + tip[1] * 2) / 3], tip, side], '#EADFC6', 1); }
        pen.circle(hub[0], hub[1], 3, '#5A4636', 1); }],
      [0.3, 0.76, () => house(F, pen, 0.12, 0.46, 0.58, 0.9, 14, k.wall, k.roof, 13)],
      [0.78, 0.82, () => { for (const [u, v] of [[0.66, 0.8], [0.82, 0.86], [0.74, 0.92]]) { const p = F.P(u, v, 2.5); const c = pen.ctx; c.beginPath(); c.ellipse(p[0], p[1] - 4, 7, 5, 0, 0, Math.PI * 2); c.fillStyle = '#D8B85A'; c.fill(); c.lineWidth = 1.4; c.strokeStyle = PALETTE.ink; c.stroke(); pen.line([p[0] - 6, p[1] - 4], [p[0] + 6, p[1] - 4], 1, '#8A7A3A'); } }],
    ]);
  },

  // 광산 고원: 돌집 + 뾰족 첨탑 교회 + 수직갱 탑
  highland(F, pen, k) {
    F.parts([
      [0, 0, () => plaza(F, pen, '#9C9488')],
      [0.3, 0.28, () => { house(F, pen, 0.08, 0.5, 0.08, 0.46, 19, k.wall, k.roof, 10); for (let r = 1; r < 4; r++) pen.line(F.P(0.08, 0.46, 2.5 + r * 4), F.P(0.5, 0.46, 2.5 + r * 4), 0.8, 'rgba(46,36,29,.35)'); }],
      [0.8, 0.3, () => { const apex = F.P(0.8, 0.3, 54), legs = [F.P(0.66, 0.16, 2.5), F.P(0.94, 0.16, 2.5), F.P(0.66, 0.44, 2.5), F.P(0.94, 0.44, 2.5)];
        for (const w of [4.6, 2.4]) for (const l of legs) pen.line(l, apex, w, w > 3 ? PALETTE.ink : '#6E5A46'); pen.circle(apex[0], apex[1], 6.5, '#8A8478', 1.8); }],
      [0.28, 0.74, () => { F.box(0.12, 0.42, 0.56, 0.92, 2.5, 22, k.wall); winV(F, pen, 0.16, 0.38, 0.92, 8, 16, 2); F.roof(0.09, 0.45, 0.53, 0.95, 22, 12, k.roof2, k.wall);
        F.box(0.3, 0.42, 0.8, 0.92, 22, 40, k.wall); F.pyramid(0.29, 0.43, 0.79, 0.93, 40, 22, k.roof); }],
      [0.76, 0.76, () => house(F, pen, 0.6, 0.92, 0.6, 0.9, 15, shade(k.wall, 0.06), k.roof2, 9)],
    ]);
  },

  // 사막: 평지붕 흙벽돌 건물 + 둥근 돔 + 야자수
  desert(F, pen, k) {
    const dome = (u, v, h, r, col) => { const p = F.P(u, v, h), c = pen.ctx; c.beginPath(); c.ellipse(p[0], p[1], r, r * 0.9, 0, Math.PI, 0); c.closePath(); c.fillStyle = col; c.fill(); c.lineWidth = 1.6; c.strokeStyle = PALETTE.ink; c.stroke(); pen.circle(p[0], p[1] - r * 0.9 - 2, 2, col, 1); };
    F.parts([
      [0, 0, () => plaza(F, pen, '#E0CCA0', 'rgba(110,80,40,.2)')],
      [0.34, 0.3, () => { F.box(0.06, 0.6, 0.08, 0.5, 2.5, 22, k.wall, shade(k.wall, 0.1)); F.box(0.06, 0.6, 0.08, 0.5, 22, 25, shade(k.wall, -0.08), shade(k.wall, 0.12));
        for (const u of [0.14, 0.3, 0.46]) pen.poly([F.P(u, 0.5, 2.5), F.P(u + 0.08, 0.5, 2.5), F.P(u + 0.08, 0.5, 12), F.P(u + 0.04, 0.5, 15), F.P(u, 0.5, 12)], GLASS, 1.1);
        dome(0.33, 0.29, 25, 16, k.roof); }],
      [0.82, 0.26, () => { F.box(0.74, 0.9, 0.14, 0.3, 2.5, 50, k.wall); winU(F, pen, 0.9, 0.17, 0.27, 34, 42, 1); F.box(0.72, 0.92, 0.12, 0.32, 50, 53, shade(k.wall, -0.1)); dome(0.82, 0.22, 53, 6, k.roof); }],
      [0.3, 0.76, () => { F.box(0.1, 0.44, 0.6, 0.92, 2.5, 14, shade(k.wall, 0.05), shade(k.wall, 0.15)); winV(F, pen, 0.14, 0.4, 0.92, 5, 10, 2); }],
      [0.78, 0.78, () => { F.box(0.6, 0.86, 0.58, 0.86, 2.5, 11, k.wall, shade(k.wall, 0.12)); }],
      [0.94, 0.94, () => palmTree(pen, F.P(0.94, 0.94, 2.5))],
      [0.05, 0.95, () => palmTree(pen, F.P(0.05, 0.95, 2.5))],
    ]);
  },

  // 설산: 가파른 지붕 산장 + 굴뚝 연기 + 지붕 위 눈
  snow(F, pen, k, time, b) {
    const chalet = (u0, u1, v0, v1, h, rh) => {
      F.box(u0, u1, v0, v1, 2.5, h, k.wall); winV(F, pen, u0 + 0.02, u1 - 0.02, v1, 2.5 + h * 0.25, 2.5 + h * 0.6, 2, '#F3D98A');
      F.roof(u0 - 0.04, u1 + 0.04, v0 - 0.04, v1 + 0.04, h, rh, k.roof, k.wall);
      const m = (v0 + v1) / 2; pen.poly([F.P(u0 - 0.04, m, h + rh), F.P(u1 + 0.04, m, h + rh), F.P(u1 + 0.04, m + (v1 - v0) * 0.22, h + rh * 0.6), F.P(u0 - 0.04, m + (v1 - v0) * 0.22, h + rh * 0.6)], '#F4F2EC', 1.2);
    };
    F.parts([
      [0, 0, () => plaza(F, pen, '#E8EAE4', 'rgba(46,36,29,.15)')],
      [0.3, 0.3, () => { chalet(0.08, 0.5, 0.08, 0.48, 16, 20); const t = F.P(0.42, 0.18, 34); F.box(0.38, 0.44, 0.14, 0.2, 26, 36, '#7A6C5A'); pen.smoke(t[0], t[1] - 4, b.seed % 7 * 0.13, time); }],
      [0.8, 0.3, () => chalet(0.64, 0.94, 0.12, 0.46, 20, 22)],
      [0.32, 0.76, () => chalet(0.14, 0.5, 0.58, 0.92, 13, 16)],
      [0.78, 0.8, () => { for (const [u, v] of [[0.66, 0.68], [0.86, 0.86]]) { const p = F.P(u, v, 2.5); pen.poly([[p[0] - 7, p[1]], [p[0], p[1] - 20], [p[0] + 7, p[1]]], '#3E5A48', 1.5); pen.poly([[p[0] - 3, p[1] - 12], [p[0], p[1] - 20], [p[0] + 3, p[1] - 12]], '#F4F2EC', 1); } }],
    ]);
  },

  // 습지: 물 위 기둥집 + 나무 보행로 + 갈대 지붕
  marsh(F, pen, k) {
    const stilt = (u0, u1, v0, v1, h) => {
      for (const [u, v] of [[u0, v1], [u1, v1], [u1, v0]]) pen.line(F.P(u + (u === u0 ? 0.02 : -0.02), v + (v === v1 ? -0.02 : 0.02), 0), F.P(u + (u === u0 ? 0.02 : -0.02), v + (v === v1 ? -0.02 : 0.02), 8), 2.6, '#5A4636');
      F.box(u0, u1, v0, v1, 8, 10, '#9A7650', '#B08A62'); F.box(u0 + 0.03, u1 - 0.03, v0 + 0.03, v1 - 0.03, 10, h, k.wall);
      winV(F, pen, u0 + 0.05, u1 - 0.05, v1 - 0.03, 13, h - 3, 2); F.roof(u0 - 0.02, u1 + 0.02, v0, v1, h, 12, k.roof, k.wall);
    };
    F.parts([
      [0, 0, () => { F.box(0.02, 0.98, 0.02, 0.98, -1, 0.5, '#6E8E86', '#7E9E96'); const c = pen.ctx; c.strokeStyle = 'rgba(230,240,236,.6)'; c.lineWidth = 1.3;
        for (const [u, v] of [[0.3, 0.55], [0.7, 0.6], [0.55, 0.9]]) { const p = F.P(u, v, 0.5); c.beginPath(); c.moveTo(p[0] - 8, p[1]); c.quadraticCurveTo(p[0] - 4, p[1] - 3, p[0], p[1]); c.quadraticCurveTo(p[0] + 4, p[1] + 3, p[0] + 8, p[1]); c.stroke(); } }],
      [0.5, 0.5, () => { F.box(0.42, 0.58, 0.04, 0.96, 4, 6, '#9A7650', '#B08A62'); F.box(0.04, 0.96, 0.44, 0.56, 4, 6, '#9A7650', '#B08A62'); }],
      [0.2, 0.22, () => stilt(0.04, 0.38, 0.06, 0.38, 24)],
      [0.78, 0.22, () => stilt(0.62, 0.96, 0.06, 0.36, 22)],
      [0.22, 0.78, () => stilt(0.06, 0.38, 0.62, 0.94, 20)],
      [0.8, 0.8, () => { for (let n = 0; n < 6; n++) { const p = F.P(0.68 + n * 0.05, 0.86 - (n % 2) * 0.06, 0.5); pen.line(p, [p[0] + 1, p[1] - 16], 1.5, '#4E6A34'); if (n % 2) pen.poly([[p[0] - 1, p[1] - 18], [p[0] + 3, p[1] - 18], [p[0] + 3, p[1] - 12], [p[0] - 1, p[1] - 12]], '#7A5236', 1); } }],
    ]);
  },

  // 화산 온천 마을: 겹지붕 목조 건물 + 김 나는 온천 + 문
  volcano(F, pen, k, time, b) {
    F.parts([
      [0, 0, () => plaza(F, pen, '#8E8070')],
      [0.32, 0.3, () => { F.box(0.08, 0.56, 0.08, 0.5, 2.5, 14, k.wall); winV(F, pen, 0.12, 0.52, 0.5, 5, 11, 4, '#8A5A44');
        F.roof(0.03, 0.61, 0.03, 0.55, 14, 7, k.roof, k.wall); F.box(0.16, 0.48, 0.16, 0.42, 21, 28, k.wall); F.roof(0.12, 0.52, 0.12, 0.46, 28, 9, k.roof, k.wall); }],
      [0.78, 0.36, () => { F.box(0.66, 0.92, 0.2, 0.5, 2.5, 4, '#6E625A', '#7E9EA6'); const p = F.P(0.79, 0.35, 4);
        pen.smoke(p[0] - 8, p[1] - 2, b.seed % 5 * 0.2, time); pen.smoke(p[0] + 6, p[1], b.seed % 3 * 0.31 + 0.5, time); }],
      [0.3, 0.8, () => house(F, pen, 0.1, 0.44, 0.6, 0.92, 13, shade(k.wall, -0.05), k.roof, 8)],
      [0.8, 0.82, () => { const l = F.P(0.68, 0.9, 2.5), r = F.P(0.9, 0.9, 2.5);
        pen.line(l, [l[0], l[1] - 26], 3.2, k.roof2); pen.line(r, [r[0], r[1] - 26], 3.2, k.roof2);
        pen.line([l[0] - 5, l[1] - 26], [r[0] + 5, r[1] - 26], 3.6, k.roof2); pen.line([l[0], l[1] - 20], [r[0], r[1] - 20], 2.2, k.roof2); }],
    ]);
  },

  // 유전 개척 마을: 앞면이 높은 목조 상점가 + 급수탑
  oilfield(F, pen, k) {
    const front = (u0, u1, v, h, col) => { pen.poly([F.P(u0, v, 2.5), F.P(u1, v, 2.5), F.P(u1, v, h + 8), F.P((u0 + u1) / 2, v, h + 12), F.P(u0, v, h + 8)], col, 1.5);
      pen.poly([F.P(u0 + 0.04, v, h), F.P(u1 - 0.04, v, h), F.P(u1 - 0.04, v, h + 6), F.P(u0 + 0.04, v, h + 6)], '#E4D6B8', 1.1); winV(F, pen, u0 + 0.03, u1 - 0.03, v, 5, h - 3, 2); };
    F.parts([
      [0, 0, () => plaza(F, pen, '#B8A27A', 'rgba(90,70,40,.25)')],
      [0.3, 0.3, () => { F.box(0.06, 0.54, 0.1, 0.46, 2.5, 16, k.wall); F.roof(0.06, 0.54, 0.1, 0.46, 16, 6, k.roof, k.wall); front(0.06, 0.3, 0.46, 16, shade(k.wall, 0.08)); front(0.3, 0.54, 0.46, 16, shade(k.wall, -0.05)); }],
      [0.82, 0.3, () => { for (const [u, v] of [[0.7, 0.42], [0.92, 0.42], [0.92, 0.18]]) pen.line(F.P(u, v, 2.5), F.P(u, v, 30), 2.4, '#5A4636');
        F.box(0.68, 0.94, 0.16, 0.44, 30, 46, '#8A6648', '#A88460'); for (let r = 1; r < 4; r++) pen.line(F.P(0.68, 0.44, 30 + r * 4), F.P(0.94, 0.44, 30 + r * 4), 1, '#5A4636');
        F.pyramid(0.66, 0.96, 0.14, 0.46, 46, 9, k.roof); }],
      [0.32, 0.78, () => { F.box(0.1, 0.5, 0.6, 0.92, 2.5, 13, shade(k.wall, 0.05)); front(0.1, 0.5, 0.92, 13, k.roof2); }],
      [0.8, 0.8, () => { for (const [u, v] of [[0.66, 0.74], [0.74, 0.86], [0.86, 0.78]]) { const p = F.P(u, v, 2.5); pen.poly([[p[0] - 5, p[1]], [p[0] + 5, p[1]], [p[0] + 5, p[1] - 10], [p[0] - 5, p[1] - 10]], '#3A3836', 1.3); pen.line([p[0] - 5, p[1] - 5], [p[0] + 5, p[1] - 5], 1.4, '#C8603E'); } }],
    ]);
  },
};

export function drawTown(F, pen, b, time) {
  const type = b ? (b.profile && b.profile.style) || b.anchor.territory.type : 'forest';
  // 숲은 시작 마을(강변마을)만 시계탑 역, 나머지 숲 마을은 통나무 마을
  const style = type === 'forest' && b && b.name !== '강변마을' ? TOWN_STYLES.forestVillage : (TOWN_STYLES[type] || TOWN_STYLES.forest);
  const v = b ? townVariant(b) : { pal: 0, seed: 1 };
  const pals = PALS[type] || PALS.forest;
  style(F, pen, pals[v.pal % pals.length], time, v);
}
