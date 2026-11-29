// 가공·제작 건물 그림 (선로가 관통)
import { PALETTE } from '../../core/config.js';
import { D4, shade } from '../../core/util.js';
import { iso } from '../camera.js';
import { drawTown, townVariant, winV } from '../townArt.js';

export const PROCESSOR_DESIGNS = {
  smelter(F, pen, b, time) {
    F.parts([
      [0.45, 0.44, () => { F.box(0.08, 0.92, 0.13, 0.78, 0, 15, '#A8503A', '#7A3A2A'); F.arch(9, '#6E3A2A'); F.box(0.22, 0.4, 0.3, 0.48, 15, 17, '#2F2D33', '#F0A040'); }],
      [0.8, 0.88, () => { F.box(0.72, 0.88, 0.8, 0.96, 0, 44, '#6E3A2A', '#2F2D33'); const t = F.P(0.8, 0.88, 44); pen.smoke(t[0], t[1] - 4, b.anchor.i * 0.37, time); }],
    ]);
  },
  sawmill(F, pen) {
    F.parts([
      [0.5, 0.12, () => { for (const u of [0.12, 0.88]) F.box(u - 0.03, u + 0.03, 0.11, 0.17, 0, 16, PALETTE.dirtDark); }],
      [0.5, 0.5, () => {
        for (const u of [0.12, 0.88]) F.box(u - 0.03, u + 0.03, 0.79, 0.85, 0, 16, PALETTE.dirtDark);
        F.roof(0.05, 0.95, 0.08, 0.88, 16, 7, PALETTE.brass);
        const c = F.P(0.5, 0.3, 22); pen.circle(c[0], c[1], 5, '#D8D8DC');
      }],
      [0.5, 0.93, () => { F.box(0.25, 0.75, 0.89, 0.98, 0, 4, '#E0B870', '#F0CC88'); F.box(0.28, 0.72, 0.9, 0.97, 4, 8, '#D8AE62', '#F0CC88'); }],
    ]);
  },
  factory(F, pen, b, time) {
    F.parts([
      [0.5, 0.5, () => { F.box(0.06, 0.94, 0.1, 0.9, 0, 16, '#8AA0B2', '#6E8496'); F.arch(10, '#5A6E80'); for (let k = 0; k < 3; k++) F.roof(0.06, 0.94, 0.1 + k * 0.2667, 0.1 + (k + 1) * 0.2667, 16, 7, '#3E6E9E', '#C8D4DE'); }],
      [0.85, 0.95, () => { F.box(0.8, 0.9, 0.76, 0.86, 18, 46, '#5A5A62', '#2F2D33'); const t = F.P(0.85, 0.81, 46); pen.smoke(t[0], t[1] - 4, b.anchor.j * 0.53, time); }],
    ]);
  },
  workshop(F, pen) {
    F.parts([
      [0.5, 0.44, () => { F.box(0.08, 0.92, 0.14, 0.78, 0, 13, PALETTE.cream); F.arch(9, '#C8B89A'); F.roof(0.05, 0.95, 0.11, 0.81, 13, 10, '#8A4A2E'); }],
      [0.85, 0.91, () => {
        const base = F.P(0.85, 0.91), top = F.P(0.85, 0.91, 18);
        pen.line(base, top, 2.4);
        const c = pen.ctx; c.beginPath(); c.roundRect(top[0] - 8, top[1] - 9, 16, 9, 2); c.fillStyle = PALETTE.gold; c.fill(); c.lineWidth = 1.6; c.strokeStyle = PALETTE.ink; c.stroke();
      }],
      [0.25, 0.9, () => { const p = F.P(0.25, 0.9); for (const dx of [-4, 0, 4]) pen.circle(p[0] + dx, p[1] - 3, 2.6, dx ? PALETTE.gold : PALETTE.red, 1.2); }],
    ]);
  },
  // 통조림공장: 선로가 지나가는 벽돌 공장 + 톱니 지붕 + 굴뚝 + 깡통 간판
  cannery(F, pen, b, time) {
    F.parts([
      [0.45, 0.44, () => {
        F.box(0.08, 0.92, 0.13, 0.78, 0, 15, '#8E6A58', '#6E5246'); F.arch(9, '#5A4034');
        for (const u0 of [0.12, 0.38, 0.64]) {
          F.box(u0, u0 + 0.24, 0.16, 0.74, 15, 17, '#5E6E7E', '#7A8A96');
          F.box(u0 + 0.16, u0 + 0.24, 0.16, 0.74, 17, 24, '#5E6E7E', '#9FB2C2');
        }
      }],
      [0.84, 0.86, () => {
        F.box(0.76, 0.9, 0.8, 0.94, 0, 40, '#6E5246', '#2F2D33');
        const t = F.P(0.83, 0.87, 40); pen.smoke(t[0], t[1] - 4, b.anchor.i * 0.41, time);
      }],
      // 깡통 간판
      [0.3, 0.9, () => {
        const p = F.P(0.3, 0.9, 0);
        pen.ctx.save(); pen.ctx.translate(p[0], p[1]);
        pen.poly([[-5, -2], [5, -2], [5, -12], [-5, -12]], '#B9B2A2', 1.3);
        pen.ctx.beginPath(); pen.ctx.ellipse(0, -12, 5, 2, 0, 0, Math.PI * 2); pen.ctx.fillStyle = '#D8D2C4'; pen.ctx.fill(); pen.ctx.stroke();
        pen.poly([[-5, -5], [5, -5], [5, -9], [-5, -9]], '#B8402E', 1);
        pen.ctx.restore();
      }],
    ]);
  },

  // ───── 테마 가공 건물 (선로가 관통) ─────
  mill(F, pen, b, time) {
    F.parts([
      [0.45, 0.44, () => {
        F.box(0.08, 0.92, 0.13, 0.78, 0, 15, '#C9B79A', '#A8987E'); F.arch(9, '#8A7A68'); F.roof(0.05, 0.95, 0.1, 0.81, 15, 9, '#8A5A44', '#C9B79A');
      }],
      [0.82, 0.86, () => {
        F.box(0.74, 0.9, 0.8, 0.96, 0, 34, '#E4D6B8', '#C9B79A'); F.pyramid(0.72, 0.92, 0.78, 0.98, 34, 8, '#8A5A44');
        // 풍차 날개
        const hub = F.P(0.82, 0.96, 30), a = Math.PI / 4; // 풍차 날개는 멈춰 있음 (X자)
        for (let k = 0; k < 4; k++) {
          const ang = a + k * Math.PI / 2, tip = [hub[0] + Math.cos(ang) * 20, hub[1] + Math.sin(ang) * 14];
          pen.line(hub, tip, 2, '#5A4636');
          const side = [hub[0] + Math.cos(ang + 0.25) * 18, hub[1] + Math.sin(ang + 0.25) * 12.6];
          pen.poly([[(hub[0] + tip[0]) / 2, (hub[1] + tip[1]) / 2], tip, side], '#EADFC6', 1);
        }
        pen.circle(hub[0], hub[1], 2.4, '#5A4636', 1);
      }],
    ]);
  },
  steelworks(F, pen, b, time) {
    F.parts([
      [0.42, 0.44, () => { F.box(0.06, 0.78, 0.12, 0.78, 0, 22, '#4A4744', '#3A3836'); F.arch(10, '#2F2D2B');
        for (const u of [0.16, 0.36, 0.56]) pen.poly([F.P(u, 0.78, 12), F.P(u + 0.1, 0.78, 12), F.P(u + 0.1, 0.78, 18), F.P(u, 0.78, 18)], '#F0A040', 1.1);
        F.sawtooth(0.06, 0.78, 0.12, 0.78, 22, 3, 9, '#5E6E7E'); }],
      [0.86, 0.3, () => { F.box(0.8, 0.94, 0.22, 0.38, 0, 52, '#6E3A2A', '#2F2D33'); const t = F.P(0.87, 0.3, 52); pen.smoke(t[0], t[1] - 4, b.anchor.i * 0.53, time); }],
      [0.88, 0.7, () => { F.box(0.8, 0.96, 0.6, 0.8, 0, 30, '#5A3A2E'); F.pyramid(0.8, 0.96, 0.6, 0.8, 30, 6, '#3A3836');
        const g = F.P(0.88, 0.8, 8); pen.circle(g[0], g[1] - 4, 4.5, '#F0A040', 1.4); pen.circle(g[0], g[1] - 4, 2, '#FFE0A0', 0); }],
    ]);
  },
  glassworks(F, pen, b, time) {
    F.parts([
      [0.4, 0.44, () => { F.box(0.06, 0.74, 0.13, 0.78, 0, 12, '#D4C08C', '#B8A472'); F.arch(9, '#9A8460');
        for (const u of [0.14, 0.34, 0.54]) { const a = F.P(u, 0.78, 3), bb = F.P(u + 0.1, 0.78, 3), c = F.P(u + 0.05, 0.78, 11); pen.poly([a, bb, [bb[0], bb[1] - 5], c, [a[0], a[1] - 5]], '#F0B860', 1.1); }
        F.roof(0.03, 0.77, 0.1, 0.81, 12, 8, '#6E8E96', '#D4C08C'); }],
      [0.84, 0.66, () => {
        // 병 모양 가마
        const p = F.P(0.84, 0.66, 0), c = pen.ctx;
        c.beginPath(); c.moveTo(p[0] - 15, p[1]); c.bezierCurveTo(p[0] - 19, p[1] - 22, p[0] - 6, p[1] - 30, p[0] - 5, p[1] - 44);
        c.lineTo(p[0] + 5, p[1] - 44); c.bezierCurveTo(p[0] + 6, p[1] - 30, p[0] + 19, p[1] - 22, p[0] + 15, p[1]); c.closePath();
        c.fillStyle = '#B07058'; c.fill(); c.lineWidth = 1.8; c.strokeStyle = PALETTE.ink; c.stroke();
        c.beginPath(); c.moveTo(p[0] + 2, p[1]); c.bezierCurveTo(p[0] + 4, p[1] - 22, p[0] + 3, p[1] - 30, p[0] + 2, p[1] - 44); c.lineTo(p[0] + 5, p[1] - 44);
        c.bezierCurveTo(p[0] + 6, p[1] - 30, p[0] + 19, p[1] - 22, p[0] + 15, p[1]); c.closePath(); c.fillStyle = 'rgba(46,36,29,.22)'; c.fill();
        pen.poly([[p[0] - 4, p[1]], [p[0] + 4, p[1]], [p[0] + 4, p[1] - 7], [p[0], p[1] - 10], [p[0] - 4, p[1] - 7]], '#F0A040', 1.2);
        pen.smoke(p[0], p[1] - 48, b.anchor.j * 0.37, time);
      }],
    ]);
  },
  tailor(F, pen) {
    F.parts([
      [0.45, 0.42, () => {
        F.box(0.1, 0.84, 0.14, 0.74, 0, 30, '#EEE6D6', '#D8CCB4'); F.arch(9, '#8A7A68');
        // 반목조: 가로·세로·대각 들보
        for (const h of [0, 15, 30]) pen.line(F.P(0.1, 0.74, h), F.P(0.84, 0.74, h), 2.2, '#5E3E28');
        for (const u of [0.1, 0.32, 0.62, 0.84]) pen.line(F.P(u, 0.74, 0), F.P(u, 0.74, 30), 2.2, '#5E3E28');
        pen.line(F.P(0.32, 0.74, 15), F.P(0.62, 0.74, 30), 2, '#5E3E28'); pen.line(F.P(0.62, 0.74, 15), F.P(0.32, 0.74, 30), 2, '#5E3E28');
        F.roof(0.06, 0.88, 0.1, 0.78, 30, 14, '#9E5040', '#EEE6D6');
        // 줄무늬 차양
        for (let k = 0; k < 5; k++) { const a = 0.14 + k * 0.13, b2 = a + 0.13;
          pen.poly([F.P(a, 0.74, 14), F.P(b2, 0.74, 14), F.P(b2, 0.86, 9), F.P(a, 0.86, 9)], k % 2 ? '#EEE6D6' : '#B8402E', 1.1); }
      }],
      [0.9, 0.9, () => { const p = F.P(0.9, 0.9, 0); pen.line(p, [p[0], p[1] - 26], 1.8, '#5A4636'); pen.line([p[0], p[1] - 26], [p[0] - 10, p[1] - 26], 1.6, '#5A4636');
        const q = [p[0] - 10, p[1] - 24];
        pen.poly([[q[0] - 6, q[1]], [q[0] + 6, q[1]], [q[0] + 8, q[1] + 14], [q[0] + 2, q[1] + 12], [q[0] - 2, q[1] + 12], [q[0] - 8, q[1] + 14]], '#6E4E3A', 1.3); }],
    ]);
  },
  papermill(F, pen, b, time) {
    F.parts([
      [0.42, 0.44, () => { F.box(0.06, 0.8, 0.13, 0.78, 0, 15, '#9A8A74', '#7A6C5A'); F.arch(9, '#6E6052');
        winV(F, pen, 0.1, 0.76, 0.78, 6, 11, 5);
        F.roof(0.03, 0.83, 0.1, 0.81, 15, 7, '#5E6E7E', '#9A8A74');
        F.box(0.2, 0.66, 0.34, 0.58, 22, 30, '#B4A488'); winV(F, pen, 0.22, 0.64, 0.58, 24, 28, 4, '#9FB2C2');
        F.roof(0.18, 0.68, 0.32, 0.6, 30, 6, '#4E5E6E', '#B4A488'); }],
      [0.9, 0.9, () => {
        const hub = F.P(0.9, 0.98, 14), a = time * 0.8 + b.anchor.i;
        pen.circle(hub[0], hub[1], 14, '#8A6648', 1.6); pen.circle(hub[0], hub[1], 10, '#6E9E9A', 1.2);
        for (let k = 0; k < 8; k++) { const ang = a + k * Math.PI / 4; pen.line(hub, [hub[0] + Math.cos(ang) * 14, hub[1] + Math.sin(ang) * 14], 1.6, '#5A4636'); }
        pen.circle(hub[0], hub[1], 2.4, '#5A4636', 1);
      }],
      [0.28, 0.92, () => { for (const [u, h] of [[0.18, 0], [0.3, 0], [0.24, 8]]) { const p = F.P(u, 0.92, h); const c = pen.ctx;
        c.beginPath(); c.ellipse(p[0], p[1] - 4, 6, 4, 0, 0, Math.PI * 2); c.fillStyle = '#F2EEE4'; c.fill(); c.lineWidth = 1.2; c.strokeStyle = PALETTE.ink; c.stroke(); pen.circle(p[0], p[1] - 4, 1.4, '#B8A488', 0); } }],
    ]);
  },
  powderworks(F, pen) {
    F.parts([
      [0.45, 0.42, () => {
        // 흙 둔덕(풀) 안의 낮은 벙커
        F.box(0.04, 0.96, 0.1, 0.8, 0, 6, '#6E8250', '#7E9460');
        F.box(0.14, 0.86, 0.2, 0.7, 6, 13, '#8A7C6A', '#6E625A'); F.arch(9, '#5E5246');
        F.box(0.12, 0.88, 0.18, 0.72, 13, 15, '#5E6E50', '#6E7E5E');
        const d = [F.P(0.4, 0.7, 6), F.P(0.6, 0.7, 6), F.P(0.6, 0.7, 12), F.P(0.4, 0.7, 12)]; pen.poly(d, '#3A3836', 1.2);
        pen.line(F.P(0.4, 0.7, 9), F.P(0.6, 0.7, 9), 1.4, '#E2C94A');
      }],
      [0.84, 0.9, () => {
        for (const [u, v] of [[0.72, 0.9], [0.84, 0.94], [0.94, 0.86]]) { const p = F.P(u, v, 0);
          pen.poly([[p[0] - 5, p[1]], [p[0] + 5, p[1]], [p[0] + 5, p[1] - 11], [p[0] - 5, p[1] - 11]], '#4A4440', 1.3);
          pen.line([p[0] - 5, p[1] - 6], [p[0] + 5, p[1] - 6], 1.8, '#B8402E'); }
      }],
      [0.18, 0.92, () => { const f = F.P(0.18, 0.92, 0); pen.line(f, [f[0], f[1] - 30], 1.8, '#5A4636'); pen.poly([[f[0], f[1] - 30], [f[0] + 13, f[1] - 26], [f[0], f[1] - 22]], '#C8402E', 1.2); }],
    ]);
  },
  refinery(F, pen, b, time) {
    F.parts([
      [0.4, 0.44, () => { F.box(0.06, 0.74, 0.16, 0.74, 0, 7, '#8A8478', '#6E6A62'); F.arch(6, '#5E5A56');
        // 배관 받침
        for (const u of [0.14, 0.4, 0.66]) pen.line(F.P(u, 0.74, 7), F.P(u, 0.74, 16), 1.8, '#5E5A56');
        pen.line(F.P(0.1, 0.74, 15), F.P(0.7, 0.74, 15), 3.4, PALETTE.ink); pen.line(F.P(0.1, 0.74, 15), F.P(0.7, 0.74, 15), 2, '#C8603E');
        pen.line(F.P(0.1, 0.74, 11), F.P(0.7, 0.74, 11), 3, PALETTE.ink); pen.line(F.P(0.1, 0.74, 11), F.P(0.7, 0.74, 11), 1.6, '#B8B0A0'); }],
      [0.84, 0.3, () => { for (const [u, h] of [[0.8, 50], [0.92, 38]]) {
        F.box(u - 0.045, u + 0.045, 0.24, 0.34, 0, h, '#C8C0B0', '#E0DACE');
        for (let k = 1; k < 5; k++) pen.line(F.P(u - 0.045, 0.34, h * k / 5), F.P(u + 0.045, 0.34, h * k / 5), 1, 'rgba(46,36,29,.4)'); }
        const t = F.P(0.8, 0.29, 50); pen.line(t, [t[0], t[1] - 8], 1.6); pen.circle(t[0], t[1] - 10, 2.5, '#F0A040', 1); pen.smoke(t[0], t[1] - 12, b.anchor.j * 0.61, time); }],
      [0.86, 0.78, () => { const p = F.P(0.86, 0.78, 0);
        for (const dx of [-7, 7]) pen.line([p[0] + dx, p[1]], [p[0] + dx * 0.6, p[1] - 10], 2, '#5E5A56');
        pen.circle(p[0], p[1] - 17, 12, '#C8603E', 1.8); pen.line([p[0] - 8, p[1] - 21], [p[0] + 2, p[1] - 25], 1.4, 'rgba(255,255,255,.5)'); }],
    ]);
  },

};
