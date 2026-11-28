// 건물 그림. 종류별 디자인을 레지스트리에 등록해 새 건물을 추가하기 쉽게 한다 (OCP).
// 로컬 좌표: u = 선로 방향, v = 선로를 가로지르는 방향 (0~1, 건물 바닥 전체).
import { PALETTE } from '../core/config.js';
import { D4, shade } from '../core/util.js';
import { iso } from './camera.js';
import { drawTown, townVariant, winV } from './townArt.js';
import { WORKS, drawWorks } from './worksArt.js';

class LocalFrame {
  // facing이 있으면 v=0 쪽이 그 방향(옆을 지나는 선로)을 향한다
  // extent = [i칸, j칸]: 직사각형 건물(저장소 2×1)도 같은 로컬 좌표로 그린다
  constructor(pen, anchor, extent, axis, throughTrack, facing = null) {
    this.pen = pen; this.throughTrack = throughTrack; this.extent = extent;
    this.c = [anchor.i + extent[0] / 2, anchor.j + extent[1] / 2];
    if (facing !== null && facing !== undefined) {
      const f = D4[facing];
      this.vd = [-f[0], -f[1]];
      this.ua = facing % 2 === 0 ? [0, 1] : [1, 0];
      axis = this.ua[0] ? 'i' : 'j';
    } else {
      this.ua = axis === 'j' ? [0, 1] : [1, 0];
      this.vd = axis === 'j' ? [1, 0] : [0, 1];
    }
    this.axis = axis;
    this.su = this.ua[0] ? extent[0] : extent[1];
    this.sv = this.vd[0] ? extent[0] : extent[1];
    const a = this.L(0.08, 0.5), b = this.L(0.92, 0.5);
    this.endU = a[0] + a[1] > b[0] + b[1] ? 0.08 : 0.92; // 화면에 보이는 쪽 끝
  }
  L(u, v) {
    const a = (u - 0.5) * this.su, b = (v - 0.5) * this.sv;
    return [this.c[0] + this.ua[0] * a + this.vd[0] * b, this.c[1] + this.ua[1] * a + this.vd[1] * b];
  }
  P(u, v, h = 0) { const p = this.L(u, v); return iso(p[0], p[1], h); }
  rect(u0, u1, v0, v1) { const a = this.L(u0, v0), b = this.L(u1, v1); return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]; }
  box(u0, u1, v0, v1, h0, h1, wall, top) { const r = this.rect(u0, u1, v0, v1); this.pen.box(r[0], r[1], r[2], r[3], h0, h1, wall, top); }
  roof(u0, u1, v0, v1, h, rh, col, end) { const r = this.rect(u0, u1, v0, v1); this.pen.gable(r[0], r[1], r[2], r[3], h, rh, col, this.axis, end); }
  pyramid(u0, u1, v0, v1, h, rh, col) { const r = this.rect(u0, u1, v0, v1); this.pen.pyramid(r[0], r[1], r[2], r[3], h, rh, col); }
  arch(hh, frame = '#8A7A68') {
    if (!this.throughTrack) return;
    const shape = (v0, v1, h) => { const w = v1 - v0; return [[v0, 0], [v0, h * 0.62], [v0 + w * 0.14, h * 0.9], [(v0 + v1) / 2, h], [v1 - w * 0.14, h * 0.9], [v1, h * 0.62], [v1, 0]].map(([v, z]) => this.P(this.endU, v, z)); };
    this.pen.poly(shape(0.27, 0.73, hh + 3), frame, 1.6);
    this.pen.poly(shape(0.32, 0.68, hh), PALETTE.ink, 1.2);
  }
  // 톱니 지붕: u 방향으로 n개의 톱니 (경사면 + 세로 유리면)
  sawtooth(u0, u1, v0, v1, h, n, th, roof, glass = '#9FB2C2') {
    const w = (u1 - u0) / n;
    for (let k = 0; k < n; k++) {
      const a = u0 + w * k, b = a + w;
      this.pen.poly([this.P(a, v1, h), this.P(b, v1, h), this.P(b, v1, h + th)], shade(roof, -0.1), 1.4);
      this.pen.poly([this.P(a, v0, h), this.P(a, v1, h), this.P(b, v1, h + th), this.P(b, v0, h + th)], roof, 1.4);
      this.pen.poly([this.P(b, v0, h), this.P(b, v1, h), this.P(b, v1, h + th), this.P(b, v0, h + th)], glass, 1.4);
    }
  }
  // 깊이 순으로 부품 그리기
  parts(list) {
    list.sort((a, b) => { const p = this.L(a[0], a[1]), q = this.L(b[0], b[1]); return p[0] + p[1] - q[0] - q[1]; });
    for (const part of list) part[2]();
  }
}

const DESIGNS = {
  mine(F, pen) {
    F.parts([
      [0.5, 0.44, () => { F.box(0.08, 0.92, 0.14, 0.74, 0, 13, '#9C8E7E'); F.arch(9); F.roof(0.05, 0.95, 0.11, 0.77, 13, 8, '#6E6A70'); }],
      [0.55, 0.87, () => {
        const apex = F.P(0.55, 0.87, 40), legs = [F.P(0.36, 0.79), F.P(0.74, 0.79), F.P(0.36, 0.97), F.P(0.74, 0.97)];
        for (const w of [4.5, 2.4]) for (const l of legs) pen.line(l, apex, w, w > 3 ? PALETTE.ink : '#8A5A32');
        pen.circle(apex[0], apex[1], 5.5, PALETTE.brass, 1.8); pen.circle(apex[0], apex[1], 1.6, PALETTE.ink, 0);
      }],
      [0.14, 0.88, () => { const p = F.P(0.14, 0.88); pen.rock(p[0] - 3, p[1], 3.5); pen.rock(p[0] + 3, p[1] + 1, 4); }],
    ]);
  },
  lumber(F, pen) {
    F.parts([
      [0.5, 0.44, () => { F.box(0.08, 0.92, 0.14, 0.76, 0, 12, '#9A6A3E', '#7A5230'); F.arch(9, '#6E4628'); F.roof(0.05, 0.95, 0.11, 0.79, 12, 9, '#3F6B3A'); }],
      [0.3, 0.89, () => { const p = F.P(0.3, 0.89); for (const [dx, dy] of [[-5, 0], [0, 0], [5, 0], [-2.5, -5], [2.5, -5]]) pen.circle(p[0] + dx, p[1] + dy - 3, 3.2, PALETTE.brass, 1.5); }],
      [0.78, 0.9, () => { const p = F.P(0.78, 0.9); pen.tree(p[0], p[1], 6, '#3F6B3A'); }],
    ]);
  },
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
  // 어장: 물 위 나무 부두 + 오두막 + 고깃배 + 그물 (v=0 쪽이 선로 쪽 땅)
  fishery(F, pen) {
    const DECK = '#9A7650', POST = '#5A4636';
    F.parts([
      [0.5, 0.3, () => {
        for (const [u, v] of [[0.12, 0.1], [0.88, 0.1], [0.12, 0.62], [0.88, 0.62]]) F.box(u - 0.03, u + 0.03, v - 0.03, v + 0.03, -6, 4, POST);
        F.box(0.06, 0.94, 0.04, 0.66, 2, 5, DECK, '#B08A62');
        for (let k = 1; k < 6; k++) { const u = 0.06 + k * 0.147; pen.line(F.P(u, 0.04, 5), F.P(u, 0.66, 5), 0.8, 'rgba(46,36,29,.35)'); }
      }],
      [0.32, 0.3, () => { F.box(0.14, 0.5, 0.1, 0.42, 5, 17, '#C9B79A', '#9E5040'); F.roof(0.11, 0.53, 0.07, 0.45, 17, 9, '#5E6E7E', '#C9B79A'); }],
      // 그물 말리는 틀
      [0.74, 0.3, () => {
        const a = F.P(0.62, 0.2, 5), b = F.P(0.88, 0.2, 5), a2 = F.P(0.62, 0.2, 20), b2 = F.P(0.88, 0.2, 20);
        pen.line(a, a2, 2, POST); pen.line(b, b2, 2, POST); pen.line(a2, b2, 1.6, POST);
        for (let k = 1; k < 5; k++) { const p = F.P(0.62 + k * 0.052, 0.2, 20), q = F.P(0.62 + k * 0.052, 0.2, 9); pen.line(p, q, 0.9, 'rgba(240,236,226,.8)'); }
        pen.line(F.P(0.62, 0.2, 15), F.P(0.88, 0.2, 15), 0.9, 'rgba(240,236,226,.8)');
      }],
      // 고깃배 (부두 바깥 물 위)
      [0.5, 0.86, () => {
        pen.poly([F.P(0.2, 0.82, 5), F.P(0.8, 0.82, 5), F.P(0.72, 0.97, 1), F.P(0.28, 0.97, 1)], '#8A5A44', 1.5);
        const m = F.P(0.5, 0.9, 5), top = F.P(0.5, 0.9, 26);
        pen.line(m, top, 1.8, POST);
        pen.poly([top, F.P(0.5, 0.9, 9), F.P(0.68, 0.9, 9)], '#EADFC6', 1.3);
      }],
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

  // ───── 테마 생산 건물 (v=0 쪽이 옆 선로) ─────
  farm(F, pen) {
    F.parts([
      [0.36, 0.36, () => { F.box(0.08, 0.64, 0.12, 0.6, 0, 14, '#A8503A', '#8A3E2C'); F.roof(0.05, 0.67, 0.09, 0.63, 14, 11, '#6E4E3A', '#C9B79A');
        const d = [F.P(0.26, 0.6, 0), F.P(0.44, 0.6, 0), F.P(0.44, 0.6, 9), F.P(0.26, 0.6, 9)]; pen.poly(d, '#EADFC6', 1.2); pen.line(d[0], d[2], 1, '#8A3E2C'); pen.line(d[1], d[3], 1, '#8A3E2C'); }],
      [0.82, 0.3, () => { F.box(0.72, 0.92, 0.16, 0.38, 0, 30, '#C9B79A', '#DCCFB4'); F.pyramid(0.7, 0.94, 0.14, 0.4, 30, 8, '#8A98A6'); }],
      [0.7, 0.84, () => { for (const u of [0.58, 0.76]) { const p = F.P(u, 0.84, 0); pen.poly([[p[0] - 4, p[1]], [p[0], p[1] - 11], [p[0] + 4, p[1]]], '#D8B85A', 1.3); } }],
    ]);
  },
  colliery(F, pen) {
    F.parts([
      [0.3, 0.34, () => { F.box(0.06, 0.5, 0.1, 0.56, 0, 10, '#5E5A56', '#4A4744'); F.roof(0.03, 0.53, 0.07, 0.59, 10, 7, '#3A3836', '#8A8478'); }],
      [0.78, 0.4, () => {
        // 나무 적재탑(티플) + 경사 슈트
        for (const [u, v] of [[0.66, 0.28], [0.9, 0.28], [0.66, 0.52], [0.9, 0.52]]) pen.line(F.P(u, v, 0), F.P(u, v, 26), 2.4, '#5A4636');
        pen.line(F.P(0.66, 0.52, 13), F.P(0.9, 0.52, 13), 1.6, '#5A4636'); pen.line(F.P(0.66, 0.52, 0), F.P(0.9, 0.52, 26), 1.4, '#5A4636');
        F.box(0.62, 0.94, 0.24, 0.56, 26, 40, '#6E5038', '#8A6648'); F.roof(0.6, 0.96, 0.22, 0.58, 40, 8, '#3A3836', '#6E5038');
        pen.poly([F.P(0.66, 0.56, 28), F.P(0.74, 0.56, 28), F.P(0.62, 0.86, 8), F.P(0.54, 0.86, 8)], '#4A4744', 1.4);
      }],
      [0.4, 0.88, () => { const p = F.P(0.4, 0.88, 0); pen.poly([[p[0] - 16, p[1] + 3], [p[0] - 2, p[1] - 13], [p[0] + 14, p[1] + 3]], '#2F2D2B', 1.5);
        pen.poly([[p[0] - 2, p[1] - 13], [p[0] + 14, p[1] + 3], [p[0] + 3, p[1] + 2]], '#3E3C3A', 0); pen.line([p[0] - 6, p[1] - 6], [p[0] - 2, p[1] - 8], 1.3, 'rgba(220,220,230,.6)'); }],
    ]);
  },
  sandpit(F, pen) {
    F.parts([
      [0.3, 0.32, () => { F.box(0.08, 0.46, 0.12, 0.46, 0, 11, '#C9A26A', '#B08A56'); F.roof(0.05, 0.49, 0.09, 0.49, 11, 7, '#8A6648', '#C9A26A'); }],
      [0.72, 0.62, () => {
        const p = F.P(0.72, 0.62, 0);
        pen.poly([[p[0] - 22, p[1] + 4], [p[0] - 2, p[1] - 18], [p[0] + 20, p[1] + 4]], '#EAD9A8', 1.6);
        pen.poly([[p[0] - 2, p[1] - 18], [p[0] + 20, p[1] + 4], [p[0] + 4, p[1] + 2]], '#D4C08C', 1.4);
        const a = F.P(0.48, 0.4, 10), b = F.P(0.7, 0.58, 22); pen.line(a, b, 4, PALETTE.ink); pen.line(a, b, 2, '#8A8478');
      }],
    ]);
  },
  lodge(F, pen) {
    F.parts([
      [0.4, 0.38, () => {
        F.box(0.1, 0.66, 0.14, 0.6, 0, 13, '#7A5236', '#5E3E28');
        for (let k = 1; k < 4; k++) pen.line(F.P(0.1, 0.6, k * 3.2), F.P(0.66, 0.6, k * 3.2), 0.9, 'rgba(46,36,29,.45)');
        F.roof(0.06, 0.7, 0.1, 0.64, 13, 11, '#3E5A48', '#7A5236');
        pen.poly([F.P(0.06, 0.37, 24), F.P(0.7, 0.37, 24), F.P(0.7, 0.5, 20), F.P(0.06, 0.5, 20)], '#F4F2EC', 1.2);
      }],
      [0.82, 0.78, () => {
        const a = F.P(0.72, 0.78, 0), b = F.P(0.94, 0.78, 0), a2 = F.P(0.72, 0.78, 16), b2 = F.P(0.94, 0.78, 16);
        pen.line(a, a2, 2, '#5A4636'); pen.line(b, b2, 2, '#5A4636'); pen.line(a2, b2, 1.6, '#5A4636');
        for (const u of [0.77, 0.84, 0.9]) { const p = F.P(u, 0.78, 15); pen.poly([[p[0] - 3, p[1]], [p[0] + 3, p[1]], [p[0] + 4, p[1] + 9], [p[0] - 4, p[1] + 9]], '#9A7454', 1.1); }
      }],
    ]);
  },
  reedbed(F, pen) {
    F.parts([
      [0.36, 0.34, () => { F.box(0.1, 0.6, 0.14, 0.52, 0, 9, '#9A7A50', '#7A6040'); F.roof(0.06, 0.64, 0.1, 0.56, 9, 10, '#B8A060', '#9A7A50'); }],
      [0.74, 0.8, () => {
        for (const [u, v] of [[0.62, 0.78], [0.76, 0.84], [0.88, 0.76]]) {
          const p = F.P(u, v, 0);
          for (let k = -2; k <= 2; k++) pen.line([p[0] + k * 1.6, p[1]], [p[0] + k * 2.4, p[1] - 13], 1.3, '#8AA060');
          pen.line([p[0] - 4, p[1] - 6], [p[0] + 4, p[1] - 6], 2, '#7A5236');
        }
      }],
    ]);
  },
  sulfurpit(F, pen, b, time) {
    F.parts([
      [0.34, 0.34, () => { F.box(0.08, 0.56, 0.12, 0.52, 0, 10, '#6E625A', '#564A42'); F.roof(0.05, 0.59, 0.09, 0.55, 10, 7, '#443A34', '#8A7A6C'); }],
      [0.74, 0.72, () => {
        const p = F.P(0.74, 0.72, 0);
        for (const [dx, h] of [[-9, 12], [-2, 18], [6, 14], [12, 9]]) pen.poly([[p[0] + dx - 4, p[1]], [p[0] + dx, p[1] - h], [p[0] + dx + 4, p[1]]], '#E2C94A', 1.4);
        pen.smoke(p[0] + 2, p[1] - 20, b.anchor.i * 0.29, time);
      }],
    ]);
  },
  oilwell(F, pen, b, time) {
    F.parts([
      [0.26, 0.3, () => { F.box(0.1, 0.42, 0.14, 0.46, 0, 18, '#5E5A56', '#3A3836'); F.box(0.1, 0.42, 0.14, 0.46, 18, 20, '#C8603E', '#B8402E'); }],
      [0.7, 0.6, () => {
        // 펌프잭: A자 받침 + 까딱이는 빔 + 말머리
        const base = F.P(0.7, 0.6, 0), pivot = F.P(0.7, 0.6, 20), tilt = Math.sin(time * 2 + b.anchor.i) * 5;
        pen.line(F.P(0.62, 0.6, 0), pivot, 2.4, '#3A3836'); pen.line(F.P(0.78, 0.6, 0), pivot, 2.4, '#3A3836');
        const head = [pivot[0] + 18, pivot[1] - tilt], tail = [pivot[0] - 16, pivot[1] + tilt];
        pen.line(tail, head, 4.5, PALETTE.ink); pen.line(tail, head, 2.6, '#C8603E');
        pen.poly([[head[0], head[1] - 5], [head[0] + 6, head[1] - 2], [head[0] + 6, head[1] + 6], [head[0], head[1] + 4]], '#3A3836', 1.3);
        pen.line([head[0] + 4, head[1] + 6], [head[0] + 4, base[1] + 6], 1.2);
        pen.poly([[tail[0] - 5, tail[1]], [tail[0] + 2, tail[1]], [tail[0] + 2, tail[1] + 7], [tail[0] - 5, tail[1] + 7]], '#5E5A56', 1.2);
      }],
    ]);
  },

  // ───── 테마별 두 번째 생산 건물 ─────
  saltpan(F, pen) {
    F.parts([
      [0.5, 0.6, () => {
        for (const [u0, v0] of [[0.08, 0.36], [0.38, 0.36], [0.68, 0.36], [0.08, 0.66], [0.38, 0.66]]) {
          F.box(u0, u0 + 0.26, v0, v0 + 0.26, 0, 2, '#8A7A60', (u0 + v0) % 0.6 > 0.3 ? '#C8DCE0' : '#E4EEF0');
        }
      }],
      [0.22, 0.16, () => { F.box(0.08, 0.36, 0.06, 0.28, 0, 10, '#C9B79A'); F.roof(0.05, 0.39, 0.03, 0.31, 10, 7, '#5E6E7E', '#C9B79A'); }],
      [0.82, 0.82, () => { const p = F.P(0.82, 0.82, 0); pen.poly([[p[0] - 12, p[1]], [p[0], p[1] - 16], [p[0] + 12, p[1]]], '#FAFAF6', 1.6); pen.poly([[p[0], p[1] - 16], [p[0] + 12, p[1]], [p[0] + 2, p[1]]], '#DCDCD4', 0);
        pen.line([p[0] + 8, p[1] - 4], [p[0] + 16, p[1] - 22], 1.8, '#8A6648'); }],
    ]);
  },
  ranch(F, pen) {
    F.parts([
      [0.28, 0.28, () => { F.box(0.06, 0.48, 0.08, 0.46, 0, 13, '#C8A070', '#A88460'); F.roof(0.03, 0.51, 0.05, 0.49, 13, 10, '#8A3E2C', '#C8A070'); }],
      [0.7, 0.66, () => {
        // 울타리
        for (let k = 0; k <= 4; k++) { const u = 0.5 + k * 0.11; pen.line(F.P(u, 0.94, 0), F.P(u, 0.94, 8), 1.8, '#8A6648'); }
        pen.line(F.P(0.5, 0.94, 6), F.P(0.94, 0.94, 6), 1.4, '#8A6648'); pen.line(F.P(0.94, 0.94, 6), F.P(0.94, 0.5, 6), 1.4, '#8A6648');
        for (const [u, v] of [[0.66, 0.66], [0.82, 0.8]]) { const q = F.P(u, v, 0), c = pen.ctx;
          for (const dx of [-3, 3]) pen.line([q[0] + dx, q[1]], [q[0] + dx, q[1] - 4], 1.6, '#3A3430');
          for (const [dx, dy, r] of [[-2, -7, 4], [2, -8, 4.5], [0, -5, 4]]) { c.beginPath(); c.arc(q[0] + dx, q[1] + dy, r, 0, 7); c.fillStyle = '#F4F0E6'; c.fill(); c.lineWidth = 1.2; c.strokeStyle = PALETTE.ink; c.stroke(); }
          pen.poly([[q[0] + 6, q[1] - 9], [q[0] + 10, q[1] - 8], [q[0] + 9, q[1] - 5], [q[0] + 6, q[1] - 5]], '#3A3430', 1); }
      }],
    ]);
  },
  quarry(F, pen) {
    F.parts([
      [0.55, 0.62, () => {
        // 계단식으로 깎인 채석 구덩이
        F.box(0.3, 0.94, 0.3, 0.94, 0, 4, '#C8BEA4', '#E0D6BC'); F.box(0.42, 0.94, 0.42, 0.94, 4, 9, '#BCB298', '#D4CAB0'); F.box(0.6, 0.94, 0.6, 0.94, 9, 14, '#B0A68C', '#CABFA4');
      }],
      [0.2, 0.2, () => { const base = F.P(0.18, 0.2, 0), top = F.P(0.18, 0.2, 34), arm = F.P(0.5, 0.48, 30);
        pen.line(base, top, 3, '#5A4636'); pen.line(top, arm, 2.4, '#5A4636'); pen.line(arm, [arm[0], arm[1] + 16], 1); pen.poly([[arm[0] - 4, arm[1] + 16], [arm[0] + 4, arm[1] + 16], [arm[0] + 4, arm[1] + 21], [arm[0] - 4, arm[1] + 21]], '#E0D6BC', 1.2); }],
      [0.15, 0.82, () => { for (const [u, h] of [[0.1, 0], [0.22, 0], [0.16, 6]]) F.box(u, u + 0.1, 0.78, 0.88, h, h + 6, '#E8E0CA', '#F2ECDC'); }],
    ]);
  },
  grove(F, pen) {
    const palm = (u, v, h) => { const p = F.P(u, v, 0);
      for (let k = 0; k < 3; k++) { const a = k / 3, b = (k + 1) / 3; pen.poly([[p[0] - 2.2, p[1] - h * a], [p[0] + 2.2, p[1] - h * a], [p[0] + 1.8, p[1] - h * b], [p[0] - 1.8, p[1] - h * b]], k % 2 ? '#A88460' : '#8A6648', 1); }
      const top = [p[0], p[1] - h];
      for (const ang of [-2.9, -2.2, -1.5, -0.8, -0.2]) pen.poly([top, [top[0] + Math.cos(ang) * 8, top[1] + Math.sin(ang) * 5 - 1], [top[0] + Math.cos(ang) * 15, top[1] + Math.sin(ang) * 7 + 6]], '#5E8A44', 1.1);
      for (const [dx, dy] of [[-3, 3], [2, 4], [0, 6]]) pen.circle(top[0] + dx, top[1] + dy, 2.2, '#9A5A30', 0.9); };
    F.parts([
      [0.26, 0.24, () => { F.box(0.08, 0.42, 0.08, 0.38, 0, 10, '#E2C99A', '#EAD8B0'); F.box(0.08, 0.42, 0.08, 0.38, 10, 12, '#D4B888', '#EAD8B0'); }],
      [0.72, 0.4, () => palm(0.72, 0.4, 30)],
      [0.4, 0.78, () => palm(0.4, 0.78, 26)],
      [0.82, 0.86, () => { const p = F.P(0.82, 0.86, 0); for (const dx of [-6, 6]) { pen.poly([[p[0] + dx - 5, p[1] - 6], [p[0] + dx + 5, p[1] - 6], [p[0] + dx + 4, p[1]], [p[0] + dx - 4, p[1]]], '#B08A56', 1.2);
        for (const d2 of [-2, 1, 3]) pen.circle(p[0] + dx + d2, p[1] - 7, 1.8, '#9A5A30', 0.8); } }],
    ]);
  },
  icehouse(F, pen) {
    F.parts([
      [0.36, 0.34, () => { F.box(0.08, 0.62, 0.1, 0.56, 0, 16, '#8A6648', '#A88460');
        for (let r = 1; r < 5; r++) pen.line(F.P(0.08, 0.56, r * 3.2), F.P(0.62, 0.56, r * 3.2), 0.9, 'rgba(46,36,29,.45)');
        F.roof(0.04, 0.66, 0.06, 0.6, 16, 14, '#4E5E6E', '#8A6648');
        pen.poly([F.P(0.04, 0.33, 30), F.P(0.66, 0.33, 30), F.P(0.66, 0.46, 25), F.P(0.04, 0.46, 25)], '#F4F2EC', 1.2); }],
      [0.8, 0.78, () => { for (const [u, v, h] of [[0.7, 0.76, 0], [0.84, 0.76, 0], [0.77, 0.76, 7], [0.78, 0.9, 0]]) F.box(u - 0.06, u + 0.06, v - 0.06, v + 0.06, h, h + 7, '#BFE0EA', '#E8F4F8'); }],
    ]);
  },
  claypit(F, pen) {
    F.parts([
      [0.62, 0.64, () => { const p = F.P(0.62, 0.66, 0), c = pen.ctx; c.beginPath(); c.ellipse(p[0], p[1], 26, 12, 0, 0, Math.PI * 2); c.fillStyle = '#8A5A40'; c.fill(); c.lineWidth = 1.6; c.strokeStyle = PALETTE.ink; c.stroke();
        c.strokeStyle = 'rgba(240,220,200,.4)'; c.beginPath(); c.ellipse(p[0] - 5, p[1] - 1, 12, 4, 0, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }],
      [0.22, 0.22, () => { F.box(0.06, 0.38, 0.06, 0.36, 0, 10, '#A86A48', '#8A5A40'); F.roof(0.03, 0.41, 0.03, 0.39, 10, 7, '#9A8A50', '#A86A48'); }],
      [0.24, 0.84, () => { for (const [u, h] of [[0.12, 0], [0.24, 0], [0.18, 5]]) F.box(u, u + 0.1, 0.8, 0.88, h, h + 5, '#B07250', '#C88A64'); }],
      [0.88, 0.3, () => { const p = F.P(0.88, 0.3, 0); pen.poly([[p[0] - 8, p[1] - 6], [p[0] + 6, p[1] - 6], [p[0] + 4, p[1]], [p[0] - 6, p[1]]], '#8A8478', 1.3); pen.circle(p[0] + 7, p[1] + 1, 2.5, '#5A4636', 1); pen.line([p[0] - 8, p[1] - 6], [p[0] - 14, p[1] - 10], 1.6, '#8A6648'); }],
    ]);
  },
  obsidianpit(F, pen) {
    F.parts([
      [0.36, 0.3, () => { F.box(0.08, 0.6, 0.08, 0.5, 0, 9, '#4A4440', '#3A3430'); F.roof(0.05, 0.63, 0.05, 0.53, 9, 7, '#6E3A2A', '#4A4440'); }],
      [0.74, 0.74, () => { const p = F.P(0.74, 0.74, 0);
        for (const [dx, h, w, col] of [[-10, 14, 4, '#3A3444'], [-2, 22, 5, '#2E2A36'], [7, 16, 4, '#46405A'], [13, 10, 3, '#3A3444']]) {
          pen.poly([[p[0] + dx - w, p[1]], [p[0] + dx - w, p[1] - h * 0.7], [p[0] + dx, p[1] - h], [p[0] + dx, p[1] - h * 0.15]], col, 1.3);
          pen.poly([[p[0] + dx, p[1] - h * 0.15], [p[0] + dx, p[1] - h], [p[0] + dx + w, p[1] - h * 0.7], [p[0] + dx + w, p[1]]], shade(col, -0.2), 1.3);
          pen.line([p[0] + dx - w * 0.5, p[1] - h * 0.6], [p[0] + dx - w * 0.5, p[1] - h * 0.25], 1, 'rgba(190,170,230,.8)');
        } }],
    ]);
  },
  gaswell(F, pen, b, time) {
    F.parts([
      [0.3, 0.3, () => {
        // 밸브가 여러 개 달린 가스정 머리
        F.box(0.16, 0.34, 0.18, 0.36, 0, 18, '#8A98A6', '#A8B4C0');
        for (const h of [6, 12]) { pen.line(F.P(0.06, 0.27, h), F.P(0.44, 0.27, h), 3, PALETTE.ink); pen.line(F.P(0.06, 0.27, h), F.P(0.44, 0.27, h), 1.6, '#8A98A6'); }
        for (const [u, h] of [[0.08, 6], [0.42, 12]]) { const q = F.P(u, 0.27, h); pen.circle(q[0], q[1], 3, '#C8402E', 1.2); }
      }],
      [0.84, 0.3, () => { const base = F.P(0.84, 0.3, 0), top = F.P(0.84, 0.3, 44);
        pen.line(base, top, 4.4, PALETTE.ink); pen.line(base, top, 2.6, '#8A8478');
        const f = Math.sin(time * 9 + b.anchor.i) * 2;
        pen.poly([[top[0] - 4, top[1]], [top[0] - 2, top[1] - 9 - f], [top[0], top[1] - 16 - f], [top[0] + 3, top[1] - 8], [top[0] + 4, top[1]]], '#E8743E', 1.2);
        pen.poly([[top[0] - 1.5, top[1]], [top[0], top[1] - 7 - f], [top[0] + 1.5, top[1]]], '#F8D070', 0); }],
      [0.6, 0.8, () => { const p = F.P(0.6, 0.8, 0); for (const dx of [-6, 6]) pen.line([p[0] + dx, p[1]], [p[0] + dx * 0.6, p[1] - 8], 1.8, '#5E5A56');
        pen.circle(p[0], p[1] - 15, 9, '#C8D4DE', 1.6); pen.line([p[0] - 6, p[1] - 18], [p[0], p[1] - 21], 1.2, 'rgba(255,255,255,.7)'); }],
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

  // 저장소: 2칸 길이의 벽돌 창고 + 하역장 + 쌓인 상자(보관량에 따라)
  depot(F, pen, subject) {
    const b = subject.building, fill = b ? b.total / b.capacity() : 0.4;
    const BRICK = '#9A5E48', ROOF = '#5E6E7E';
    F.parts([
      [0.5, 0.3, () => {
        F.box(0.04, 0.96, 0.08, 0.62, 0, 20, BRICK, '#B07058');
        // 큰 문들 (보이는 앞면 v=0.62)
        for (const u0 of [0.12, 0.4, 0.68]) {
          const u1 = u0 + 0.2;
          pen.poly([F.P(u0, 0.62, 0), F.P(u1, 0.62, 0), F.P(u1, 0.62, 13), F.P(u0, 0.62, 13)], '#4E3A2C', 1.3);
          pen.line(F.P(u0, 0.62, 0), F.P(u1, 0.62, 13), 1, 'rgba(228,214,184,.5)');
          pen.line(F.P(u1, 0.62, 0), F.P(u0, 0.62, 13), 1, 'rgba(228,214,184,.5)');
        }
        F.roof(0.01, 0.99, 0.04, 0.66, 20, 12, ROOF, '#B07058');
        // 간판
        const p = F.P(0.5, 0.62, 17);
        pen.poly([[p[0] - 13, p[1] - 4], [p[0] + 13, p[1] - 4], [p[0] + 13, p[1] + 3], [p[0] - 13, p[1] + 3]], '#E4D6B8', 1.2);
      }],
      // 하역장(나무 데크)
      [0.5, 0.8, () => F.box(0.04, 0.96, 0.62, 0.96, 0, 4, '#8A6648', '#B08A62')],
      // 상자 더미 (보관량만큼)
      ...[[0.14, 0.8], [0.3, 0.84], [0.5, 0.8], [0.7, 0.84], [0.86, 0.8]].slice(0, Math.max(1, Math.ceil(fill * 5))).map(([u, v], k) => [u, v + 0.01, () => {
        F.box(u - 0.06, u + 0.06, v - 0.07, v + 0.07, 4, 11, k % 2 ? '#C9A26A' : '#A88454', '#D8B880');
        if (fill > 0.6) F.box(u - 0.05, u + 0.05, v - 0.06, v + 0.06, 11, 17, '#B8935E', '#D8B880');
      }]),
    ]);
  },

  // 마을: 테마별 양식 + 이름에 따른 변형 (townArt.js)
  city(F, pen, subject, time) { drawTown(F, pen, subject.building, time); },

};

export class BuildingArt {
  constructor(pen) { this.pen = pen; }
  // subject: { type, anchor, axis, size, throughTrack } — 실제 건물이든 미리보기든 같은 형태
  draw(subject, time) {
    const ext = subject.extent || [subject.size || 1, subject.size || 1];
    const F = new LocalFrame(this.pen, subject.anchor, ext, subject.axis || 'i', subject.throughTrack, subject.facing);
    if (DESIGNS[subject.type]) DESIGNS[subject.type](F, this.pen, subject, time);
    else if (WORKS[subject.type]) drawWorks(subject.type, F, this.pen, subject, time);
  }
  static subjectOf(b) {
    return { type: b.type, anchor: b.anchor, axis: b.kind === 'city' ? townVariant(b).axis : b.axis, extent: b.extent, throughTrack: b.anchor.hasTrack, building: b,
      facing: b.kind === 'producer' ? b.facing ?? null : null };
  }
}
