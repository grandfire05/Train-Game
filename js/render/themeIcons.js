// 테마 아이콘: 둥근 배지(테마 색) 안에 테마 상징 하나. 지도 위 건물 배지와 건설 카드·설명 칸에 같이 쓴다.
// 새 테마는 THEME_BADGE에 색 하나, THEME_ICONS에 그림 함수 하나만 추가하면 된다.
import { PALETTE } from '../core/config.js';
import { tone } from './pen.js';

export const THEME_BADGE = {
  forest: '#5E7F45', coast: '#4F7F98', farm: '#C9A23E', highland: '#8A7B66', desert: '#D9A653',
  snow: '#9DB7C6', marsh: '#5E7A62', volcano: '#A8452F', oilfield: '#4A3F36',
};

// 아이콘 좌표계: 가운데 (0,0), 반지름 10 안쪽. 외곽선은 ti.ink
function tiShape(c, pts, fill, lw = 1.3) {
  c.beginPath(); pts.forEach((p, k) => (k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath();
  if (fill) { c.fillStyle = tone(fill); c.fill(); }
  if (lw) { c.lineWidth = lw; c.strokeStyle = PALETTE.ink; c.stroke(); }
}
function tiCircle(c, x, y, r, fill, lw = 1.3) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { c.fillStyle = tone(fill); c.fill(); }
  if (lw) { c.lineWidth = lw; c.strokeStyle = PALETTE.ink; c.stroke(); }
}
function tiLine(c, pts, col, lw) {
  c.beginPath(); pts.forEach((p, k) => (k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
  c.lineWidth = lw; c.strokeStyle = tone(col); c.stroke();
}

export const THEME_ICONS = {
  // 숲: 2단 침엽수
  forest(c) {
    tiShape(c, [[-1.3, 4.5], [1.3, 4.5], [1.3, 7], [-1.3, 7]], '#7A5236');
    tiShape(c, [[0, -1.5], [6, 5], [-6, 5]], '#4F8A44');
    tiShape(c, [[0, -7], [4.6, -0.5], [-4.6, -0.5]], '#6BA457');
  },
  // 바다: 물고기 + 물결
  coast(c) {
    tiShape(c, [[-6, -1], [-2, -5], [3, -4.5], [6, -1.5], [3, 1.5], [-2, 2], [-6, -1]], '#E7E2D2');
    tiShape(c, [[5.2, -1.5], [8.5, -4.5], [8.5, 1.5]], '#E7E2D2');
    tiCircle(c, -2.8, -1.8, 0.9, PALETTE.ink, 0);
    tiLine(c, [[-7, 5], [-4.5, 3.5], [-2, 5], [0.5, 3.5], [3, 5], [5.5, 3.5], [8, 5]], '#E7E2D2', 1.8);
  },
  // 평원·농장: 밀 이삭
  farm(c) {
    tiLine(c, [[0, 7.5], [0, -6]], '#7A5A26', 1.6);
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
      const y = -4.5 + k * 3.4;
      c.save(); c.translate(s * 2.1, y); c.rotate(s * 0.55);
      c.beginPath(); c.ellipse(0, 0, 1.6, 2.8, 0, 0, Math.PI * 2);
      c.fillStyle = tone('#F2D27A'); c.fill(); c.lineWidth = 1.1; c.strokeStyle = PALETTE.ink; c.stroke(); c.restore();
    }
    c.beginPath(); c.ellipse(0, -7, 1.5, 2.4, 0, 0, Math.PI * 2);
    c.fillStyle = tone('#F2D27A'); c.fill(); c.lineWidth = 1.1; c.strokeStyle = PALETTE.ink; c.stroke();
  },
  // 광산 고원: 곡괭이
  highland(c) {
    tiLine(c, [[-5, 6.5], [4, -2.5]], PALETTE.ink, 3.6);
    tiLine(c, [[-5, 6.5], [4, -2.5]], '#B07A48', 2);
    c.beginPath(); c.moveTo(-6, -3.5); c.quadraticCurveTo(2, -9.5, 7.5, 2.5);
    c.lineWidth = 3.8; c.strokeStyle = PALETTE.ink; c.stroke();
    c.lineWidth = 2.2; c.strokeStyle = tone('#D6D3CC'); c.stroke();
  },
  // 사막: 해 + 모래 언덕
  desert(c) {
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4;
      tiLine(c, [[3.5 + Math.cos(a) * 3.6, -3.5 + Math.sin(a) * 3.6], [3.5 + Math.cos(a) * 5.4, -3.5 + Math.sin(a) * 5.4]], '#F6E08A', 1.5);
    }
    tiCircle(c, 3.5, -3.5, 2.6, '#F6E08A', 1.1);
    c.beginPath(); c.moveTo(-8.5, 6.5); c.quadraticCurveTo(-4, 0, 1.5, 4); c.quadraticCurveTo(5, 2, 8.5, 6.5); c.closePath();
    c.fillStyle = tone('#E9C27A'); c.fill(); c.lineWidth = 1.3; c.strokeStyle = PALETTE.ink; c.stroke();
  },
  // 설산: 눈송이
  snow(c) {
    for (let k = 0; k < 3; k++) {
      const a = k * Math.PI / 3, dx = Math.cos(a) * 7, dy = Math.sin(a) * 7;
      tiLine(c, [[-dx, -dy], [dx, dy]], PALETTE.ink, 3.4);
    }
    for (let k = 0; k < 3; k++) {
      const a = k * Math.PI / 3, dx = Math.cos(a) * 7, dy = Math.sin(a) * 7;
      tiLine(c, [[-dx, -dy], [dx, dy]], '#FFFFFF', 1.7);
    }
    tiCircle(c, 0, 0, 1.8, '#FFFFFF', 1.1);
  },
  // 호수·습지: 부들
  marsh(c) {
    tiLine(c, [[-2.5, 8], [-2.5, -2]], '#6E9A4E', 1.5);
    tiLine(c, [[2.8, 8], [2.8, 0]], '#6E9A4E', 1.5);
    tiShape(c, [[-4, -1], [-1, -1], [-1, -7], [-4, -7]], '#8A5A34', 1.2);
    tiShape(c, [[1.3, 1], [4.3, 1], [4.3, -4.5], [1.3, -4.5]], '#8A5A34', 1.2);
    tiLine(c, [[-6.5, 7.5], [-4.5, 1.5]], '#6E9A4E', 1.3);
    tiLine(c, [[6.5, 7.5], [5.5, 3]], '#6E9A4E', 1.3);
  },
  // 화산: 분화하는 산
  volcano(c) {
    tiShape(c, [[-8, 7], [-2.5, -2.5], [2.5, -2.5], [8, 7]], '#5A4A42');
    tiShape(c, [[-2.5, -2.5], [2.5, -2.5], [1.4, 0.5], [0, -0.6], [-1.4, 0.8]], '#E2683C', 1.1);
    tiCircle(c, -2.5, -6, 1.6, '#F2A04A', 1.1);
    tiCircle(c, 1.5, -7.5, 2, '#E2683C', 1.1);
  },
  // 유전: 기름 방울
  oilfield(c) {
    c.beginPath(); c.moveTo(0, -8); c.bezierCurveTo(4, -2.5, 6, 0.5, 6, 3); c.arc(0, 3, 6, 0, Math.PI); c.bezierCurveTo(-6, 0.5, -4, -2.5, 0, -8);
    c.fillStyle = tone('#2B2622'); c.fill(); c.lineWidth = 1.3; c.strokeStyle = '#F0E2C0'; c.stroke();
    c.beginPath(); c.ellipse(-2.4, 2.5, 1.2, 2.2, 0.3, 0, Math.PI * 2); c.fillStyle = 'rgba(240,226,192,.75)'; c.fill();
  },
};

// (x, y) 가운데에 반지름 r 배지
export function drawThemeBadge(c, theme, x, y, r) {
  const key = THEME_ICONS[theme] ? theme : 'forest';
  c.save(); c.translate(x, y);
  c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2);
  c.fillStyle = tone(THEME_BADGE[key]); c.fill();
  c.lineWidth = Math.max(1.4, r * 0.18); c.strokeStyle = PALETTE.ink; c.stroke();
  c.beginPath(); c.arc(0, 0, r * 0.82, 0, Math.PI * 2); c.lineWidth = Math.max(0.8, r * 0.08); c.strokeStyle = 'rgba(240,226,192,.55)'; c.stroke();
  const s = r / 11; c.scale(s, s);
  c.lineJoin = 'round'; c.lineCap = 'round';
  THEME_ICONS[key](c);
  c.restore();
}

// HTML용 이미지 주소 (건설 카드·설명 칸)
export function themeIconUrls(px = 56) {
  const out = {};
  for (const theme of Object.keys(THEME_ICONS)) {
    const cv = document.createElement('canvas'); cv.width = cv.height = px;
    drawThemeBadge(cv.getContext('2d'), theme, px / 2, px / 2, px / 2 - 2);
    out[theme] = cv.toDataURL();
  }
  return out;
}
