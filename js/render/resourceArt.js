// 자원 칸 그림. 칸마다 바닥 패치(자원 종류가 한눈에 보이게) + 면이 나뉜 입체 소품.
// 새 자원은 RESOURCE_ART에 함수 하나만 추가하면 된다 (OCP).
import { PALETTE } from '../core/config.js';
import { shade } from '../core/util.js';
import { iso } from './camera.js';

const INK = PALETTE.ink;
const OBS2 = '#3A3430';

// 칸 안쪽으로 살짝 들어간 마름모 바닥
export function resPatch(pen, t, fill, inset = 0.1) {
  const a = inset, b = 1 - inset;
  pen.poly([iso(t.i + a, t.j + a), iso(t.i + b, t.j + a), iso(t.i + b, t.j + b), iso(t.i + a, t.j + b)], fill, 1.2, 'rgba(46,36,29,.4)');
}

// 면이 셋으로 나뉜 바위 (윗면 밝게, 왼쪽 중간, 오른쪽 어둡게)
export function resBoulder(pen, x, y, r, base) {
  const L = [[x - r, y], [x - r * 0.7, y - r * 0.85], [x - r * 0.05, y - r * 0.45], [x, y + r * 0.45]];
  const R = [[x - r * 0.05, y - r * 0.45], [x + r * 0.75, y - r * 0.8], [x + r, y], [x, y + r * 0.45]];
  const T = [[x - r * 0.7, y - r * 0.85], [x - r * 0.1, y - r * 1.25], [x + r * 0.75, y - r * 0.8], [x - r * 0.05, y - r * 0.45]];
  pen.poly(L, shade(base, -0.05), 1.5); pen.poly(R, shade(base, -0.3), 1.5); pen.poly(T, shade(base, 0.18), 1.5);
}

// 겹겹이 쌓인 침엽수 (햇빛 쪽 절반은 밝게)
export function resConifer(pen, x, y, h, col) {
  pen.poly([[x - 1.6, y], [x + 1.6, y], [x + 1.6, y - h * 0.22], [x - 1.6, y - h * 0.22]], '#5A4636', 1.2);
  for (let k = 0; k < 3; k++) {
    const by = y - h * (0.18 + k * 0.24), w = h * (0.34 - k * 0.07), ty = by - h * 0.36;
    pen.poly([[x - w, by], [x, ty], [x + w, by]], col, 1.5);
    pen.poly([[x, ty], [x + w, by], [x + w * 0.15, by]], shade(col, -0.22), 0);
  }
}

export function resLog(pen, x, y, len, ang = 0.46) {
  const dx = Math.cos(ang) * len, dy = Math.sin(ang) * len * 0.5;
  pen.poly([[x, y - 3], [x + dx, y + dy - 3], [x + dx, y + dy + 3], [x, y + 3]], '#8A6648', 1.3);
  const c = pen.ctx; c.beginPath(); c.ellipse(x, y, 2.4, 3.2, 0, 0, Math.PI * 2); c.fillStyle = '#D8B880'; c.fill(); c.lineWidth = 1.2; c.strokeStyle = INK; c.stroke();
}

export function resCrystal(pen, x, y, h, w, col) {
  pen.poly([[x - w, y], [x - w, y - h * 0.7], [x, y - h], [x, y - h * 0.15]], col, 1.3);
  pen.poly([[x, y - h * 0.15], [x, y - h], [x + w, y - h * 0.7], [x + w, y]], shade(col, -0.25), 1.3);
  pen.line([x - w * 0.5, y - h * 0.6], [x - w * 0.5, y - h * 0.2], 1, 'rgba(255,255,255,.55)');
}

export function resWisp(pen, x, y, k = 1) {
  for (let n = 0; n < 3; n++) pen.circle(x + n * 3 * k, y - n * 6, 3 + n * 1.3, `rgba(240,236,226,${0.7 - n * 0.18})`, 0);
}

export const RESOURCE_ART = {
  // v6.7 광산 대륙 자원
  manganese(pen, t, x, y) {
    resPatch(pen, t, '#8A7A86');
    resBoulder(pen, x - 7, y + 2, 7, '#7A6A7A'); resBoulder(pen, x + 7, y + 1, 6, '#8E7E8E');
    resCrystal(pen, x - 1, y - 2, 12, 4, '#B08AB8'); resCrystal(pen, x + 4, y + 1, 9, 3, '#9A72A2');
  },
  ironsand(pen, t, x, y) {
    resPatch(pen, t, '#5A5A60', 0.08);
    for (const [dx, dy] of [[-10, 0], [-4, -6], [4, -3], [10, 2], [0, 5], [-6, 6], [7, 7]]) pen.circle(x + dx, y + dy, 2.2, '#2E2E34', 0);
    for (const [dx, dy] of [[-8, -3], [6, 3], [2, -7]]) pen.circle(x + dx, y + dy, 1.2, '#8A8A96', 0);
  },
  hardwood(pen, t, x, y) {
    resPatch(pen, t, '#6E7A4A');
    pen.circle(x - 5, y - 10, 9, '#4E6A34', 1.4); pen.circle(x + 6, y - 7, 8, '#5A7A3E', 1.4);
    pen.line([x - 5, y - 2], [x - 5, y + 6], 3, '#6A4A2E'); pen.line([x + 6, y], [x + 6, y + 7], 3, '#6A4A2E');
    resLog(pen, x - 2, y + 8, 10);
  },
  // v7.6 항만 대륙 자원
  zincore(pen, t, x, y) {
    resPatch(pen, t, '#7E8A92');
    resBoulder(pen, x - 7, y + 2, 7, '#8A98A2'); resBoulder(pen, x + 7, y + 1, 6, '#76848E');
    resCrystal(pen, x, y - 1, 9, 3.5, '#C8D6DE');
  },
  tinore(pen, t, x, y) {
    resPatch(pen, t, '#9A8E7A', 0.08);
    for (const [dx, dy] of [[-10, 0], [-4, -6], [4, -3], [10, 2], [0, 5], [-6, 6], [7, 7]]) pen.circle(x + dx, y + dy, 2.4, '#4E4A46', 0);
    for (const [dx, dy] of [[-8, -3], [6, 3], [2, -7]]) pen.circle(x + dx, y + dy, 1.3, '#E2E2E6', 0);
  },
  // v7.5 공업 대륙 자원
  nickelore(pen, t, x, y) {
    resPatch(pen, t, '#7A806C');
    resBoulder(pen, x - 7, y + 2, 7, '#6E7462'); resBoulder(pen, x + 7, y + 1, 6, '#80866E'); resBoulder(pen, x, y - 5, 5, '#8A9078');
    for (const [dx, dy] of [[-8, 1], [-5, -1], [6, 0], [8, 3], [1, -6]]) pen.circle(x + dx, y + dy, 1.6, '#D8DCC8', 0);
  },
  bauxite(pen, t, x, y) {
    resPatch(pen, t, '#A8644A');
    resBoulder(pen, x - 7, y + 2, 7, '#B86A48'); resBoulder(pen, x + 7, y + 1, 6, '#A45A3E');
    for (const [dx, dy] of [[-3, 6], [4, 6], [10, -2], [-10, -2], [0, -4]]) pen.circle(x + dx, y + dy, 2.2, '#C87A56', 0);
  },
  // v7.4 수력 대륙 자원
  copperore(pen, t, x, y) {
    resPatch(pen, t, '#8A7A64');
    resBoulder(pen, x - 7, y + 2, 7, '#7A6A56'); resBoulder(pen, x + 7, y + 1, 6, '#8A7660');
    for (const [dx, dy] of [[-8, 0], [-4, 3], [6, -1], [9, 2], [0, -5]]) pen.circle(x + dx, y + dy, 1.8, '#5EB09A', 0);
    for (const [dx, dy] of [[-6, -2], [5, 3]]) pen.circle(x + dx, y + dy, 1.4, '#D8884E', 0);
  },
  quartz(pen, t, x, y) {
    resPatch(pen, t, '#B8B2A8', 0.08);
    resCrystal(pen, x - 5, y + 2, 13, 4, '#F2F0F6'); resCrystal(pen, x + 3, y + 3, 10, 3.5, '#E2DCEC'); resCrystal(pen, x + 8, y + 1, 7, 3, '#D6D0E2');
  },
  // v7.3 유전 대륙 자원
  latex(pen, t, x, y) {
    resPatch(pen, t, '#6E8A4E');
    for (const [dx, dy, r] of [[-7, -9, 8], [6, -11, 9]]) { pen.line([x + dx, y + dy + 6], [x + dx, y + dy + 16], 3, '#7A6A56'); pen.circle(x + dx, y + dy, r, '#3E6A34', 1.4); }
    pen.circle(x - 7, y + 4, 2.4, '#F2EEE2', 1); pen.circle(x + 6, y + 3, 2.4, '#F2EEE2', 1);
  },
  phosphate(pen, t, x, y) {
    resPatch(pen, t, '#C8BC9A');
    resBoulder(pen, x - 7, y + 2, 7, '#D8CCAA'); resBoulder(pen, x + 7, y + 1, 6, '#C2B48E'); resBoulder(pen, x, y - 5, 5, '#E2D8BC');
    for (const [dx, dy] of [[-3, 6], [4, 6], [10, -3]]) pen.circle(x + dx, y + dy, 1.4, '#9A8E6E', 0);
  },
  ore(pen, t, x, y) {
    resPatch(pen, t, '#9A9082');
    resBoulder(pen, x - 8, y + 3, 8, '#9C978F'); resBoulder(pen, x + 8, y + 1, 7, '#A8A298'); resBoulder(pen, x - 1, y - 5, 6, '#8E8A84');
    for (const [dx, dy] of [[-10, -2], [6, -3], [-2, -10], [10, 2]]) pen.poly([[x + dx, y + dy], [x + dx + 2.5, y + dy - 1.5], [x + dx + 1.5, y + dy + 1.5]], '#D6A04A', 0.8);
    for (const [dx, dy] of [[-14, 6], [12, 7], [2, 9]]) pen.circle(x + dx, y + dy, 1.2, '#7A746C', 0);
  },
  coal(pen, t, x, y) {
    resPatch(pen, t, '#5E5850');
    resBoulder(pen, x - 7, y + 3, 8, '#3A3836'); resBoulder(pen, x + 8, y + 2, 7, '#46423E'); resBoulder(pen, x, y - 5, 6, '#34322F');
    for (const [dx, dy] of [[-9, -3], [7, -2], [0, -11]]) pen.line([x + dx, y + dy], [x + dx + 3, y + dy - 1], 1.4, 'rgba(220,220,230,.7)');
    pen.poly([[x + 12, y + 8], [x + 17, y + 6], [x + 15, y + 10]], '#2A2826', 1);
  },
  wood(pen, t, x, y) {
    resPatch(pen, t, '#6E8A4E');
    resConifer(pen, x - 9, y - 1, 26, '#3F6B3A'); resConifer(pen, x + 6, y - 4, 22, '#4E7B3E'); resConifer(pen, x + 1, y + 6, 30, '#355E33');
    resLog(pen, x + 9, y + 6, 10); resLog(pen, x + 11, y + 2, 9);
    pen.poly([[x - 15, y + 5], [x - 10, y + 5], [x - 10, y + 2], [x - 15, y + 2]], '#8A6648', 1.2);
    const c = pen.ctx; c.beginPath(); c.ellipse(x - 12.5, y + 2, 2.6, 1.3, 0, 0, Math.PI * 2); c.fillStyle = '#D8B880'; c.fill(); c.stroke();
  },
  salt(pen, t, x, y) {
    resPatch(pen, t, '#E8E2D2', 0.06);
    // 증발 염판 4칸 + 소금 더미
    for (const [du, dv] of [[0.18, 0.18], [0.5, 0.18], [0.18, 0.5], [0.5, 0.5]]) {
      const a = t.i + du, b = t.j + dv;
      pen.poly([iso(a, b), iso(a + 0.28, b), iso(a + 0.28, b + 0.28), iso(a, b + 0.28)], (du + dv) % 0.64 ? '#C8DCE0' : '#DCE8EA', 1, 'rgba(46,36,29,.35)');
    }
    for (const [dx, dy, r] of [[10, 4, 7], [16, 9, 5]]) {
      pen.poly([[x + dx - r, y + dy], [x + dx, y + dy - r * 1.3], [x + dx + r, y + dy]], '#FAFAF6', 1.4);
      pen.poly([[x + dx, y + dy - r * 1.3], [x + dx + r, y + dy], [x + dx + r * 0.2, y + dy]], '#DCDCD4', 0);
    }
  },
  wool(pen, t, x, y) {
    resPatch(pen, t, '#8EA65E', 0.08);
    const sheep = (sx, sy, flip) => {
      for (const dx of [-4, -1, 3, 6]) pen.line([sx + dx * flip, sy], [sx + dx * flip, sy - 4], 1.8, OBS2);
      const c = pen.ctx;
      for (const [dx, dy, r] of [[-3, -8, 4.5], [2, -9, 5], [6, -7, 4], [0, -5, 4.5]]) { c.beginPath(); c.arc(sx + dx * flip, sy + dy, r, 0, Math.PI * 2); c.fillStyle = '#F4F0E6'; c.fill(); c.lineWidth = 1.3; c.strokeStyle = INK; c.stroke(); }
      pen.poly([[sx + 8 * flip, sy - 10], [sx + 13 * flip, sy - 9], [sx + 12 * flip, sy - 5], [sx + 8 * flip, sy - 6]], '#3A3430', 1.1);
    };
    sheep(x - 8, y + 4, 1); sheep(x + 8, y - 2, -1);
    for (const k of [0, 1, 2]) pen.line([x - 16 + k * 6, y + 10 - k * 3], [x - 16 + k * 6, y + 3 - k * 3], 1.6, '#8A6648');
    pen.line([x - 17, y + 7], [x - 3, y], 1.4, '#8A6648');
  },
  limestone(pen, t, x, y) {
    resPatch(pen, t, '#D4CAB0');
    // 각진 석회석 덩이 (깎인 면)
    const block = (bx, by, w, h, col) => {
      pen.poly([[bx - w, by], [bx - w, by - h], [bx, by - h + w * 0.5], [bx, by + w * 0.5]], col, 1.4);
      pen.poly([[bx, by + w * 0.5], [bx, by - h + w * 0.5], [bx + w, by - h], [bx + w, by]], shade(col, -0.22), 1.4);
      pen.poly([[bx - w, by - h], [bx, by - h - w * 0.5], [bx + w, by - h], [bx, by - h + w * 0.5]], shade(col, 0.12), 1.4);
    };
    block(x - 7, y + 5, 7, 9, '#E8E0CA'); block(x + 7, y + 3, 6, 12, '#DED4BA'); block(x, y - 5, 5, 6, '#EEE6D2');
    for (const [dx, dy] of [[-14, 8], [13, 9]]) pen.circle(x + dx, y + dy, 1.4, '#C8BEA4', 0);
  },
  dates(pen, t, x, y) {
    resPatch(pen, t, '#DCC490');
    const palm = (px, py, h) => {
      for (let k = 0; k < 3; k++) { const a = k / 3, b2 = (k + 1) / 3; pen.poly([[px - 2, py - h * a], [px + 2, py - h * a], [px + 1.6, py - h * b2], [px - 1.6, py - h * b2]], k % 2 ? '#A88460' : '#8A6648', 1); }
      const top = [px, py - h];
      for (const ang of [-2.8, -2.2, -1.5, -0.9, -0.3]) pen.poly([top, [top[0] + Math.cos(ang) * 7, top[1] + Math.sin(ang) * 5 - 1], [top[0] + Math.cos(ang) * 13, top[1] + Math.sin(ang) * 6 + 6]], '#5E8A44', 1.1);
      for (const [dx, dy] of [[-3, 3], [2, 4], [0, 6]]) pen.circle(top[0] + dx, top[1] + dy, 2, '#9A5A30', 0.9);
    };
    palm(x - 6, y + 4, 22); palm(x + 8, y + 1, 18);
    const bx = x + 13, by = y + 9; pen.poly([[bx - 5, by - 5], [bx + 5, by - 5], [bx + 4, by + 1], [bx - 4, by + 1]], '#B08A56', 1.2);
    for (const dx of [-2, 0.5, 3]) pen.circle(bx + dx, by - 6, 1.7, '#9A5A30', 0.8);
  },
  ice(pen, t, x, y) {
    resPatch(pen, t, '#DCEAEE');
    const cube = (bx, by, w, col) => {
      pen.poly([[bx - w, by], [bx - w, by - w], [bx, by - w * 0.5], [bx, by + w * 0.5]], col, 1.3);
      pen.poly([[bx, by + w * 0.5], [bx, by - w * 0.5], [bx + w, by - w], [bx + w, by]], shade(col, -0.18), 1.3);
      pen.poly([[bx - w, by - w], [bx, by - w * 1.5], [bx + w, by - w], [bx, by - w * 0.5]], '#F4FAFC', 1.3);
      pen.line([bx - w * 0.6, by - w * 0.4], [bx - w * 0.6, by - w * 0.05], 1, 'rgba(255,255,255,.8)');
    };
    cube(x - 7, y + 6, 7, '#BFE0EA'); cube(x + 8, y + 5, 6, '#B0D6E2'); cube(x, y - 4, 6, '#C8E6EE');
    pen.line([x + 12, y - 4], [x + 18, y - 14], 1.8, '#8A6648'); pen.poly([[x + 16, y - 12], [x + 21, y - 16], [x + 20, y - 10]], '#8A8478', 1);
  },
  clay(pen, t, x, y) {
    const c = pen.ctx;
    c.beginPath(); c.ellipse(x, y + 2, 17, 8, 0, 0, Math.PI * 2); c.fillStyle = '#8A5A40'; c.fill(); c.lineWidth = 1.3; c.strokeStyle = 'rgba(46,36,29,.5)'; c.stroke();
    c.strokeStyle = 'rgba(240,220,200,.45)'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(x - 4, y + 1, 8, 2.6, 0, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
    for (const [dx, dy, w] of [[-8, 0, 7], [7, -2, 6]]) {
      pen.poly([[x + dx - w, y + dy], [x + dx - w * 0.3, y + dy - w * 0.9], [x + dx + w * 0.5, y + dy - w * 0.8], [x + dx + w, y + dy]], '#B07250', 1.4);
      pen.poly([[x + dx + w * 0.5, y + dy - w * 0.8], [x + dx + w, y + dy], [x + dx + w * 0.2, y + dy]], '#8E5A3C', 0);
    }
    pen.line([x + 13, y + 6], [x + 15, y - 8], 2, '#8A6648');
  },
  obsidian(pen, t, x, y) {
    resPatch(pen, t, '#6E625A');
    resCrystal(pen, x - 6, y + 5, 16, 4, '#3A3444'); resCrystal(pen, x + 4, y + 7, 22, 4.5, '#2E2A36'); resCrystal(pen, x + 11, y + 4, 12, 3.4, '#46405A');
    resCrystal(pen, x - 13, y + 7, 9, 3, '#3A3444');
    for (const [dx, dy] of [[-5, -6], [4, -10], [11, -4]]) pen.line([x + dx, y + dy], [x + dx + 1.5, y + dy - 3], 1.2, 'rgba(190,170,230,.8)');
  },
  gas(pen, t, x, y) {
    resPatch(pen, t, '#A89A74');
    // 땅에서 새어 나오는 불꽃 두 곳 + 밸브 달린 배관
    const flame = (fx, fy, h) => {
      pen.poly([[fx - 4, fy], [fx - 3, fy - h * 0.6], [fx, fy - h], [fx + 3, fy - h * 0.55], [fx + 4, fy]], '#E8743E', 1.3);
      pen.poly([[fx - 2, fy], [fx - 1, fy - h * 0.45], [fx + 1, fy - h * 0.6], [fx + 2, fy]], '#8AB0C8', 0);
      pen.circle(fx, fy + 1, 4, 'rgba(46,36,29,.35)', 0);
    };
    flame(x - 8, y + 4, 14); flame(x + 4, y + 7, 10);
    pen.line([x + 8, y - 2], [x + 18, y + 3], 4, INK); pen.line([x + 8, y - 2], [x + 18, y + 3], 2.2, '#8A98A6');
    pen.line([x + 12, y], [x + 12, y - 7], 2, INK); pen.circle(x + 12, y - 8, 3, '#C8402E', 1.2);
  },
  fish(pen, t, x, y) {
    const c = pen.ctx;
    c.save(); c.beginPath(); c.ellipse(x, y + 1, 17, 8, 0, 0, Math.PI * 2); c.fillStyle = 'rgba(40,70,90,.28)'; c.fill(); c.restore();
    c.strokeStyle = 'rgba(235,244,240,.85)'; c.lineWidth = 1.4;
    for (const r of [6, 11]) { c.beginPath(); c.ellipse(x - 3, y + 2, r, r * 0.45, 0, 0, Math.PI * 2); c.stroke(); }
    // 뛰어오르는 물고기
    pen.poly([[x - 2, y - 8], [x + 6, y - 15], [x + 12, y - 12], [x + 6, y - 7]], '#C8B48A', 1.4);
    pen.poly([[x - 2, y - 8], [x - 7, y - 5], [x - 5, y - 11]], '#B09A70', 1.2);
    pen.circle(x + 9, y - 12.5, 0.9, INK, 0);
    for (const [dx, dy] of [[-8, -2], [-11, -6], [13, -4]]) pen.circle(x + dx, y + dy, 1.4, 'rgba(235,244,240,.9)', 0);
    // 부표
    pen.poly([[x + 12, y + 5], [x + 18, y + 5], [x + 17, y - 1], [x + 13, y - 1]], '#E4D6B8', 1.2);
    pen.poly([[x + 12.5, y + 2], [x + 17.5, y + 2], [x + 17, y - 1], [x + 13, y - 1]], '#C8402E', 0);
  },
  wheat(pen, t, x, y) {
    resPatch(pen, t, '#C9A84E', 0.06);
    const c = pen.ctx;
    for (let r = -2; r <= 2; r++) for (let k = -3; k <= 3; k++) {
      const bx = x + k * 5 + r * 5, by = y + r * 4 - k * 2.5;
      if (Math.abs(bx - x) > 20 - Math.abs(by - y) * 1.5) continue;
      c.strokeStyle = '#8A7A3A'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(bx, by + 2); c.lineTo(bx + 1, by - 8); c.stroke();
      c.beginPath(); c.ellipse(bx + 1, by - 10, 1.8, 3.6, 0.2, 0, Math.PI * 2); c.fillStyle = '#E8C860'; c.fill(); c.lineWidth = 1; c.strokeStyle = INK; c.stroke();
    }
    // 묶은 밀단
    pen.poly([[x + 12, y + 8], [x + 20, y + 8], [x + 18, y - 6], [x + 14, y - 6]], '#D8B85A', 1.4);
    pen.line([x + 13.5, y + 2], [x + 18.5, y + 2], 2, '#8A5A44');
  },
  sand(pen, t, x, y) {
    resPatch(pen, t, '#E0C890');
    const dune = (dx, dy, w, h, col) => {
      pen.poly([[x + dx - w, y + dy], [x + dx - w * 0.2, y + dy - h], [x + dx + w * 0.4, y + dy - h * 0.8], [x + dx + w, y + dy]], col, 1.5);
      pen.poly([[x + dx - w * 0.2, y + dy - h], [x + dx + w * 0.4, y + dy - h * 0.8], [x + dx + w, y + dy], [x + dx + w * 0.1, y + dy]], shade(col, -0.15), 0);
      pen.line([x + dx - w * 0.6, y + dy - h * 0.4], [x + dx, y + dy - h * 0.7], 1, 'rgba(255,248,230,.8)');
    };
    dune(-6, 4, 13, 12, '#EAD4A0'); dune(8, 6, 10, 9, '#E2CB94');
    pen.line([x + 14, y - 2], [x + 10, y - 14], 2, '#8A6648');
    pen.poly([[x + 13, y - 3], [x + 17, y - 1], [x + 15, y + 3], [x + 11, y + 1]], '#8A8478', 1.2);
  },
  fur(pen, t, x, y) {
    resPatch(pen, t, t.territory.theme.snowy ? '#EEF0EA' : '#A8A07E');
    // 사슴: 몸통·다리·목·머리·뿔
    const body = '#8A6648';
    for (const dx of [-7, -3, 5, 8]) pen.line([x + dx, y], [x + dx, y - 9], 2.2, INK);
    pen.poly([[x - 9, y - 9], [x + 10, y - 10], [x + 11, y - 16], [x - 8, y - 16]], body, 1.5);
    pen.poly([[x + 8, y - 15], [x + 13, y - 24], [x + 17, y - 23], [x + 12, y - 13]], body, 1.4);
    pen.poly([[x + 13, y - 24], [x + 20, y - 23], [x + 19, y - 20], [x + 15, y - 21]], shade(body, -0.1), 1.3);
    for (const s of [-1, 1]) {
      const bx = x + 15 + s, by = y - 25;
      pen.line([bx, by], [bx + 5 * s - 2, by - 9], 1.6, '#E4D6B8');
      pen.line([bx + 2 * s - 1, by - 4], [bx + 6 * s - 2, by - 5], 1.4, '#E4D6B8');
    }
    pen.poly([[x - 9, y - 15], [x - 13, y - 13], [x - 9, y - 11]], '#E4D6B8', 1);
    for (const [dx, dy] of [[-16, 6], [-12, 9], [-6, 8], [-2, 11]]) pen.circle(x + dx, y + dy, 1.2, 'rgba(46,36,29,.45)', 0);
  },
  reed(pen, t, x, y) {
    const c = pen.ctx;
    c.beginPath(); c.ellipse(x, y + 2, 18, 8, 0, 0, Math.PI * 2); c.fillStyle = '#6E8478'; c.fill(); c.lineWidth = 1.2; c.strokeStyle = 'rgba(46,36,29,.4)'; c.stroke();
    for (let k = -4; k <= 4; k++) {
      const bx = x + k * 3.6, by = y + 3 + (k % 2) * 2, h = 18 + (k * 7 % 5);
      pen.line([bx, by], [bx + k * 0.4, by - h], 1.6, '#4E6A34');
      if (k % 2 === 0) pen.poly([[bx + k * 0.4 - 1.7, by - h - 1], [bx + k * 0.4 + 1.7, by - h - 1], [bx + k * 0.4 + 1.7, by - h + 6], [bx + k * 0.4 - 1.7, by - h + 6]], '#7A5236', 1);
      else pen.line([bx, by - 5], [bx + 6, by - 11], 1.3, '#6E8A44');
    }
  },
  sulfur(pen, t, x, y) {
    resPatch(pen, t, '#9A8A5E');
    pen.line([x - 14, y + 2], [x - 4, y + 5], 1.4, 'rgba(46,36,29,.6)'); pen.line([x - 4, y + 5], [x + 4, y + 1], 1.4, 'rgba(46,36,29,.6)');
    resCrystal(pen, x - 6, y + 4, 16, 3.5, '#E8CF4E'); resCrystal(pen, x + 2, y + 6, 22, 4, '#F0D85A'); resCrystal(pen, x + 9, y + 3, 13, 3.2, '#DCC044');
    resCrystal(pen, x - 12, y + 6, 9, 2.6, '#E2C94A');
    resWisp(pen, x - 4, y - 18); resWisp(pen, x + 8, y - 22, -1);
  },
  oil(pen, t, x, y) {
    const c = pen.ctx;
    c.beginPath(); c.ellipse(x - 2, y + 3, 15, 6.5, 0, 0, Math.PI * 2); c.fillStyle = '#26221F'; c.fill(); c.lineWidth = 1.5; c.strokeStyle = INK; c.stroke();
    c.strokeStyle = 'rgba(170,150,200,.55)'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(x - 5, y + 2, 7, 2.6, 0, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
    c.strokeStyle = 'rgba(200,180,110,.45)'; c.beginPath(); c.ellipse(x + 3, y + 5, 5, 1.8, 0, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
    for (const [dx, dy, r] of [[-9, 2, 1.6], [6, 1, 1.2], [1, 6, 1]]) pen.circle(x + dx, y + dy, r, 'rgba(120,110,130,.8)', 0.8);
    // 작은 나무 유정 탑
    const bx = x + 12, top = [bx, y - 26];
    pen.line([bx - 6, y + 1], top, 2, '#5A4636'); pen.line([bx + 6, y + 1], top, 2, '#5A4636');
    for (const k of [0.35, 0.65]) { const yy = y + 1 - 27 * k, w = 6 * (1 - k); pen.line([bx - w, yy], [bx + w, yy], 1.4, '#5A4636'); }
  },
};
