// 지을 수 없는 장식 칸(바위산·울창한 숲·모래 언덕) 그림. 자원 칸과 같은 규칙:
// 안쪽 바닥 패치 + 밝은 윗면 / 왼쪽 / 어두운 오른쪽 3톤 입체 + 고동색 외곽선. 테마에 따라 색과 모양이 바뀐다.
import { PALETTE } from '../core/config.js';
import { shade } from '../core/util.js';
import { resPatch, resBoulder, resConifer } from './resourceArt.js';

const OBS_INK = PALETTE.ink;

// 산 하나: 왼쪽 면·오른쪽 면 + 층리 + (선택) 눈 덮인 봉우리
function obsPeak(pen, x, y, w, h, base, { snow = 0, glow = false } = {}) {
  const L = [x - w, y], R = [x + w, y], F = [x + w * 0.1, y + w * 0.32], A = [x - w * 0.08, y - h];
  pen.poly([L, A, F], shade(base, 0.04), 1.6);
  pen.poly([A, R, F], shade(base, -0.28), 1.6);
  for (const k of [0.35, 0.62]) {
    const p = [A[0] + (L[0] - A[0]) * k, A[1] + (L[1] - A[1]) * k], q = [A[0] + (F[0] - A[0]) * k * 0.9, A[1] + (F[1] - A[1]) * k * 0.9];
    pen.line(p, [q[0] - 2, q[1] + 2], 1, 'rgba(46,36,29,.28)');
  }
  if (snow) {
    const at = (P, k) => [A[0] + (P[0] - A[0]) * k, A[1] + (P[1] - A[1]) * k];
    pen.poly([A, at(L, snow), at(L, snow * 0.7), at(F, snow * 0.75), at(F, snow * 0.55), at(R, snow * 0.85), at(R, snow)], '#F4F2EC', 1.4);
    pen.poly([A, at(F, snow * 0.55), at(R, snow * 0.85), at(R, snow)], '#D8DCD8', 0);
  }
  if (glow) {
    const at = (P, k) => [A[0] + (P[0] - A[0]) * k, A[1] + (P[1] - A[1]) * k];
    pen.line(at(L, 0.4), at(F, 0.7), 2.4, '#E8743E'); pen.line(at(F, 0.7), at(R, 0.9), 2, '#E8743E');
    pen.line(at(L, 0.4), at(F, 0.7), 0.9, '#FFD08A');
  }
}

// 둥근 활엽수: 아래쪽 어두운 반달 + 위쪽 밝은 하이라이트
function obsLeafTree(pen, x, y, r, col) {
  pen.poly([[x - 1.8, y], [x + 1.8, y], [x + 1.8, y - r * 0.9], [x - 1.8, y - r * 0.9]], '#5A4636', 1.2);
  const c = pen.ctx, cy = y - r * 0.9 - r * 0.85;
  c.beginPath(); c.arc(x, cy, r, 0, Math.PI * 2); c.fillStyle = col; c.fill();
  c.beginPath(); c.arc(x, cy, r, 0.1, Math.PI * 0.95); c.arc(x - r * 0.15, cy - r * 0.15, r * 0.75, Math.PI * 0.95, 0.1, true); c.closePath(); c.fillStyle = shade(col, -0.2); c.fill();
  c.beginPath(); c.arc(x - r * 0.35, cy - r * 0.4, r * 0.3, 0, Math.PI * 2); c.fillStyle = 'rgba(255,255,255,.28)'; c.fill();
  c.beginPath(); c.arc(x, cy, r, 0, Math.PI * 2); c.lineWidth = 1.6; c.strokeStyle = OBS_INK; c.stroke();
}

function obsSnowyConifer(pen, x, y, h) {
  resConifer(pen, x, y, h, '#3E5A48');
  pen.poly([[x - h * 0.13, y - h * 0.66], [x, y - h * 0.9], [x + h * 0.13, y - h * 0.66]], '#F4F2EC', 1.2);
  pen.poly([[x - h * 0.27, y - h * 0.18], [x - h * 0.1, y - h * 0.26], [x + h * 0.27, y - h * 0.18]], '#F4F2EC', 1);
}

// 야자수: 마디진 굽은 줄기 + 뾰족 잎 6장 + 열매
function obsPalm(pen, x, y, h, lean = 1) {
  const top = [x + 5 * lean, y - h];
  for (let k = 0; k < 4; k++) {
    const a = k / 4, b = (k + 1) / 4, p = [x + 5 * lean * a * a, y - h * a], q = [x + 5 * lean * b * b, y - h * b];
    pen.poly([[p[0] - 2.2, p[1]], [p[0] + 2.2, p[1]], [q[0] + 1.8, q[1]], [q[0] - 1.8, q[1]]], k % 2 ? '#A88460' : '#8A6648', 1.1);
  }
  for (const ang of [-2.9, -2.3, -1.6, -0.9, -0.3, 0.25]) {
    const tip = [top[0] + Math.cos(ang) * 15, top[1] + Math.sin(ang) * 8 + 6], mid = [top[0] + Math.cos(ang) * 8, top[1] + Math.sin(ang) * 6 - 1];
    pen.poly([top, [mid[0] + 2, mid[1] - 2], tip, [mid[0] - 1, mid[1] + 2]], ang < -1.6 ? '#5E8A44' : '#4E7B3E', 1.2);
  }
  pen.circle(top[0] - 1, top[1] + 2, 1.8, '#6E5038', 0.8); pen.circle(top[0] + 2, top[1] + 3, 1.8, '#6E5038', 0.8);
}

// 초승달 모래 언덕: 볕 면 + 그늘 면 + 바람 물결
function obsDune(pen, x, y, w, h, col) {
  const L = [x - w, y + 2], R = [x + w, y + 2], C = [x - w * 0.1, y - h], B = [x + w * 0.2, y + 4];
  pen.poly([L, C, [x + w * 0.45, y - h * 0.45], R, B], col, 1.5);
  pen.poly([C, [x + w * 0.45, y - h * 0.45], R, [x + w * 0.15, y - h * 0.1]], shade(col, -0.16), 0);
  pen.line(C, [x + w * 0.45, y - h * 0.45], 1.4, 'rgba(255,248,230,.9)');
  for (const k of [0.35, 0.65]) pen.line([L[0] + w * k * 0.6, y - h * k * 0.3], [L[0] + w * k * 1.3, y - h * k * 0.55], 0.9, 'rgba(120,90,50,.35)');
}

export const GROUND_ART = {
  rock(pen, t, x, y, th) {
    const type = t.territory.type, volcano = type === 'volcano';
    const base = volcano ? '#5E524A' : th.snowy ? '#A89C8C' : type === 'oilfield' ? '#B07A58' : '#A8987E';
    resPatch(pen, t, volcano ? '#6E625A' : th.snowy ? '#E0E2DC' : shade(base, 0.12), 0.08);
    obsPeak(pen, x + 11, y + 1, 13, 20, shade(base, -0.06), { snow: th.snowy ? 0.55 : 0, glow: volcano });
    obsPeak(pen, x - 5, y + 5, 19, th.snowy ? 38 : 32, base, { snow: th.snowy ? 0.5 : volcano ? 0 : 0.28, glow: volcano });
    resBoulder(pen, x - 16, y + 9, 4, shade(base, 0.05)); resBoulder(pen, x + 15, y + 9, 3.5, shade(base, -0.05));
  },
  dense(pen, t, x, y, th) {
    const type = t.territory.type;
    if (type === 'desert' || type === 'coast' || t.surface === 1) {
      resPatch(pen, t, '#D8C48E', 0.12);
      obsPalm(pen, x - 7, y + 4, 26, 1); obsPalm(pen, x + 8, y + 1, 22, -1); return;
    }
    if (type === 'farm' || type === 'marsh') {
      resPatch(pen, t, type === 'marsh' ? '#5E7A4A' : '#7E944E', 0.1);
      obsLeafTree(pen, x - 9, y + 1, 7.5, '#4E7B3E'); obsLeafTree(pen, x + 9, y - 1, 7, '#5E8A44'); obsLeafTree(pen, x, y + 8, 8, '#3F6B3A'); return;
    }
    resPatch(pen, t, th.snowy ? '#E4E8E2' : '#5E7A44', 0.08);
    const trees = [[-10, -2, 24], [8, -4, 22], [-2, 2, 30], [12, 5, 20], [-12, 7, 19]];
    for (const [dx, dy, h] of trees) th.snowy ? obsSnowyConifer(pen, x + dx, y + dy, h) : resConifer(pen, x + dx, y + dy, h, dy > 3 ? '#355E33' : '#3F6B3A');
  },
  obsDune(pen, t, x, y) {
    resPatch(pen, t, '#E2C890', 0.08);
    obsDune(pen, x - 6, y + 2, 15, 13, '#E8D09C'); obsDune(pen, x + 9, y + 7, 11, 9, '#DEC48C');
  },
};
