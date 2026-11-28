// 순수 유틸리티: 상태를 갖지 않는 함수만 둔다.

export const D4 = [[1, 0], [0, 1], [-1, 0], [0, -1]];

export const tileKey = (i, j) => i + ',' + j;

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export const mod = (a, n) => ((a % n) + n) % n;

export function dirBetween(a, b) {
  const di = b.i - a.i, dj = b.j - a.j;
  return D4.findIndex(([x, y]) => x === di && y === dj);
}

export function createRng(seed) {
  let a = seed;
  return function rng() {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

export function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  let r = n >> 16, g = n >> 8 & 255, b = n & 255;
  const m = f < 0 ? 0 : 255, k = Math.abs(f);
  r = Math.round(r + (m - r) * k); g = Math.round(g + (m - g) * k); b = Math.round(b + (m - b) * k);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

export function mixColor(a, b, t) {
  const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
  const c = s => Math.round(((x >> s) & 255) * (1 - t) + ((y >> s) & 255) * t);
  return `rgb(${c(16)},${c(8)},${c(0)})`;
}

// 10만 이상은 만·억 단위로 짧게 (예: 12.5만, 340만, 1.2억)
export const formatGold = n => {
  n = Math.floor(n);
  const a = Math.abs(n);
  if (a < 100000) return n.toLocaleString('ko-KR');
  if (a < 1e8) return `${+(n / 1e4).toFixed(a < 1e6 ? 1 : 0)}만`;
  return `${+(n / 1e8).toFixed(a < 1e9 ? 2 : 1)}억`;
};

export function formatDuration(sec) {
  const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60);
  return h ? `${h}시간 ${m}분` : m ? `${m}분` : `${Math.floor(sec)}초`;
}

export function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
