// 캔버스 그리기 도구 모음 (굵은 외곽선 + 단색 면 + 3톤 입체). 게임 규칙은 모른다.
import { PALETTE, TONE } from '../core/config.js';
import { shade } from '../core/util.js';
import { iso } from './camera.js';

// 모든 그림 색을 한 곳에서 톤 보정한다 (채도↓, 살짝 따뜻하게). 결과는 캐시.
const toneCache = new Map();
export function tone(c) {
  if (typeof c !== 'string' || c[0] !== '#') return c;
  if (toneCache.has(c)) return toneCache.get(c);
  const n = parseInt(c.slice(1), 16);
  let r = (n >> 16) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  let h = 0, s = 0;
  if (mx !== mn) {
    const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6;
  }
  s *= TONE.saturation;
  const hue2 = (p, q, t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  r = hue2(p, q, h + 1 / 3); g = hue2(p, q, h); b = hue2(p, q, h - 1 / 3);
  r = Math.min(1, r + TONE.warmth); b = Math.max(0, b - TONE.warmth);
  const out = '#' + [r, g, b].map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
  toneCache.set(c, out);
  return out;
}

export class Pen {
  constructor(ctx) { this.ctx = ctx; }

  poly(pts, fill, lw = 1.8, stroke = PALETTE.ink) {
    const c = this.ctx;
    c.beginPath(); pts.forEach((p, k) => (k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath();
    if (fill) { c.fillStyle = tone(fill); c.fill(); }
    if (lw) { c.lineWidth = lw; c.strokeStyle = stroke; c.stroke(); }
  }

  diamond(i, j, w = 1, h = 1, z = 0) { return [iso(i, j, z), iso(i + w, j, z), iso(i + w, j + h, z), iso(i, j + h, z)]; }

  box(i0, j0, i1, j1, h0, h1, wall, top) {
    this.poly([iso(i0, j1, h0), iso(i1, j1, h0), iso(i1, j1, h1), iso(i0, j1, h1)], wall);
    this.poly([iso(i1, j0, h0), iso(i1, j1, h0), iso(i1, j1, h1), iso(i1, j0, h1)], shade(wall, -0.22));
    this.poly([iso(i0, j0, h1), iso(i1, j0, h1), iso(i1, j1, h1), iso(i0, j1, h1)], top || shade(wall, 0.18));
  }

  gable(i0, j0, i1, j1, h, rh, col, axis, end = '#D8C49C') {
    if (axis === 'i') {
      const m = (j0 + j1) / 2;
      this.poly([iso(i0, j0, h), iso(i1, j0, h), iso(i1, m, h + rh), iso(i0, m, h + rh)], shade(col, 0.15));
      this.poly([iso(i1, j0, h), iso(i1, j1, h), iso(i1, m, h + rh)], end);
      this.poly([iso(i0, j1, h), iso(i1, j1, h), iso(i1, m, h + rh), iso(i0, m, h + rh)], col);
    } else {
      const m = (i0 + i1) / 2;
      this.poly([iso(i0, j0, h), iso(i0, j1, h), iso(m, j1, h + rh), iso(m, j0, h + rh)], shade(col, 0.15));
      this.poly([iso(i0, j1, h), iso(i1, j1, h), iso(m, j1, h + rh)], end);
      this.poly([iso(i1, j0, h), iso(i1, j1, h), iso(m, j1, h + rh), iso(m, j0, h + rh)], shade(col, -0.18));
    }
  }

  pyramid(i0, j0, i1, j1, h, rh, col) {
    const apex = iso((i0 + i1) / 2, (j0 + j1) / 2, h + rh);
    this.poly([iso(i0, j1, h), iso(i1, j1, h), apex], col);
    this.poly([iso(i1, j0, h), iso(i1, j1, h), apex], shade(col, -0.2));
  }

  circle(x, y, r, fill, lw = 1.6) {
    const c = this.ctx;
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
    if (fill) { c.fillStyle = tone(fill); c.fill(); }
    if (lw) { c.lineWidth = lw; c.strokeStyle = PALETTE.ink; c.stroke(); }
  }

  line(a, b, w, color = PALETTE.ink) {
    const c = this.ctx; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineWidth = w; c.strokeStyle = color; c.stroke();
  }

  tree(x, y, r, color) {
    const c = this.ctx;
    c.lineWidth = 1.8; c.strokeStyle = PALETTE.ink; c.fillStyle = PALETTE.dirtDark;
    c.fillRect(x - 1.5, y - 5, 3, 6); c.strokeRect(x - 1.5, y - 5, 3, 6);
    c.beginPath(); c.arc(x, y - 5 - r, r, 0, 7); c.fillStyle = tone(color); c.fill();
    c.beginPath(); c.arc(x, y - 5 - r, r, 0.15, Math.PI * 0.95); c.closePath(); c.fillStyle = tone(shade(color, -0.18)); c.fill();
    c.beginPath(); c.arc(x, y - 5 - r, r, 0, 7); c.stroke();
    c.beginPath(); c.arc(x - r * 0.35, y - 5 - r * 1.35, r * 0.28, 0, 7); c.fillStyle = 'rgba(255,255,255,.3)'; c.fill();
  }

  rock(x, y, r) {
    this.poly([[x - r, y], [x - r * 0.6, y - r * 0.9], [x + r * 0.3, y - r * 1.1], [x + r, y - r * 0.2], [x + r * 0.7, y + r * 0.3], [x - r * 0.5, y + r * 0.35]], '#9C9AA2', 1.6);
    this.poly([[x + r * 0.3, y - r * 1.1], [x + r, y - r * 0.2], [x + r * 0.7, y + r * 0.3], [x + r * 0.1, y - r * 0.1]], '#6E6C74', 1.6);
  }

  label(text, x, y, size = 12, color = PALETTE.ink, halo = PALETTE.cream) {
    const c = this.ctx;
    c.font = `${size}px Jua, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 3.5; c.strokeStyle = halo; c.strokeText(text, x, y); c.fillStyle = color; c.fillText(text, x, y);
  }

  // 반환: 화면(월드) 좌표의 사각형 — 클릭 판정용
  pill(text, x, y, { size = 13, fill = PALETTE.wood, color = PALETTE.cream } = {}) {
    const c = this.ctx;
    c.font = `${size}px Jua, sans-serif`;
    const w = c.measureText(text).width + size * 1.4, h = size * 1.9;
    c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, h / 2); c.fillStyle = tone(fill); c.fill(); c.lineWidth = 2; c.strokeStyle = PALETTE.ink; c.stroke();
    c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x, y + 1);
    return { x: x - w / 2, y: y - h / 2, w, h };
  }

  meter(x, y, frac, color, w = 26) {
    const c = this.ctx;
    c.lineWidth = 1.5; c.strokeStyle = PALETTE.ink;
    c.fillStyle = PALETTE.wood; c.fillRect(x - w / 2, y, w, 5);
    c.fillStyle = tone(color); c.fillRect(x - w / 2, y, w * Math.max(0, Math.min(1, frac)), 5);
    c.strokeRect(x - w / 2, y, w, 5);
  }

  smoke(x, y, seed, time) {
    const c = this.ctx;
    for (let k = 0; k < 3; k++) {
      const ph = (time * 0.6 + seed + k / 3) % 1, r = 3 + ph * 5;
      c.beginPath(); c.arc(x + ph * 10, y - ph * 22, r, 0, 7);
      c.fillStyle = `rgba(244,238,226,${0.95 - ph * 0.8})`; c.fill();
      c.lineWidth = 1.4; c.strokeStyle = `rgba(42,30,24,${0.8 - ph * 0.7})`; c.stroke();
    }
  }
}
