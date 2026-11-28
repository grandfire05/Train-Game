// 건물 그림. 종류별 디자인을 레지스트리에 등록해 새 건물을 추가하기 쉽게 한다 (OCP).
// 로컬 좌표: u = 선로 방향, v = 선로를 가로지르는 방향 (0~1, 건물 바닥 전체).
import { PALETTE } from '../core/config.js';
import { D4 } from '../core/util.js';
import { iso } from './camera.js';

class LocalFrame {
  // facing이 있으면 v=0 쪽이 그 방향(옆을 지나는 선로)을 향한다
  constructor(pen, anchor, size, axis, throughTrack, facing = null) {
    this.pen = pen; this.size = size; this.throughTrack = throughTrack;
    this.c = [anchor.i + size / 2, anchor.j + size / 2];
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
    const a = this.L(0.08, 0.5), b = this.L(0.92, 0.5);
    this.endU = a[0] + a[1] > b[0] + b[1] ? 0.08 : 0.92; // 화면에 보이는 쪽 끝
  }
  L(u, v) { const s = this.size; return [this.c[0] + (this.ua[0] * (u - 0.5) + this.vd[0] * (v - 0.5)) * s, this.c[1] + (this.ua[1] * (u - 0.5) + this.vd[1] * (v - 0.5)) * s]; }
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
  // 마을: 2×2 전체를 쓰는 하나의 큰 역사(驛舍) — 광장 바닥 + 본관 + 양쪽 별관 + 시계탑 + 앞 차양
  city(F, pen) {
    const WALL = '#E4D6B8', TRIM = '#B8A07A', ROOF = '#9E5040', ROOF2 = '#5E6E7E', GLASS = '#3E4A52';
    // 보이는 앞면(v=v1)에 창문 줄
    const windowsV = (u0, u1, v, h0, h1, n) => {
      const w = (u1 - u0) / n;
      for (let k = 0; k < n; k++) {
        const a = u0 + w * (k + 0.25), b = u0 + w * (k + 0.75);
        pen.poly([F.P(a, v, h0), F.P(b, v, h0), F.P(b, v, h1), F.P(a, v, h1)], GLASS, 1.1);
      }
    };
    const windowsU = (u, v0, v1, h0, h1, n) => {
      const w = (v1 - v0) / n;
      for (let k = 0; k < n; k++) {
        const a = v0 + w * (k + 0.25), b = v0 + w * (k + 0.75);
        pen.poly([F.P(u, a, h0), F.P(u, b, h0), F.P(u, b, h1), F.P(u, a, h1)], GLASS, 1.1);
      }
    };
    F.parts([
      // 광장(자갈 바닥) — 가장 먼저
      [0.0, 0.0, () => {
        F.box(0.02, 0.98, 0.02, 0.98, 0, 2.5, '#A89C86', '#C9BDA3');
        for (let k = 1; k < 6; k++) { const t = 0.02 + k * 0.16; pen.line(F.P(t, 0.02, 2.5), F.P(t, 0.98, 2.5), 0.8, 'rgba(46,36,29,.25)'); pen.line(F.P(0.02, t, 2.5), F.P(0.98, t, 2.5), 0.8, 'rgba(46,36,29,.25)'); }
      }],
      // 본관 (뒤쪽 긴 건물)
      [0.5, 0.3, () => {
        F.box(0.12, 0.88, 0.1, 0.5, 2.5, 26, WALL);
        F.box(0.12, 0.88, 0.1, 0.5, 13, 15, TRIM);
        windowsV(0.14, 0.4, 0.5, 5, 11, 3); windowsV(0.6, 0.86, 0.5, 5, 11, 3);
        windowsV(0.14, 0.4, 0.5, 17, 23, 3); windowsV(0.6, 0.86, 0.5, 17, 23, 3);
        windowsU(0.88, 0.14, 0.46, 17, 23, 3);
        F.roof(0.09, 0.91, 0.07, 0.53, 26, 15, ROOF, '#D8C49C');
      }],
      // 시계탑
      [0.5, 0.56, () => {
        F.box(0.4, 0.6, 0.44, 0.64, 2.5, 60, '#D8C49C');
        F.box(0.38, 0.62, 0.42, 0.66, 44, 47, TRIM);
        const c = F.P(0.5, 0.64, 53);
        pen.ctx.save(); pen.ctx.translate(c[0] - 6, c[1] + 3); pen.ctx.scale(0.8, 1);
        pen.circle(0, 0, 6, '#F4EEE2', 1.6); pen.line([0, 0], [0, -4], 1.4); pen.line([0, 0], [3, 1], 1.4);
        pen.ctx.restore();
        windowsV(0.44, 0.56, 0.64, 26, 38, 1);
        F.pyramid(0.37, 0.63, 0.41, 0.67, 60, 22, ROOF2);
        const top = F.P(0.5, 0.54, 82), tip = [top[0], top[1] - 16];
        pen.line(top, tip, 1.8);
        pen.poly([tip, [tip[0] + 12, tip[1] + 3], [tip[0], tip[1] + 7]], '#C8604E', 1.4);
      }],
      // 왼쪽 별관
      [0.17, 0.72, () => {
        F.box(0.06, 0.3, 0.5, 0.9, 2.5, 18, WALL);
        windowsV(0.08, 0.28, 0.9, 6, 13, 2);
        F.pyramid(0.04, 0.32, 0.48, 0.92, 18, 13, ROOF);
      }],
      // 앞 차양 (기둥 + 평지붕) — 승강장 느낌
      [0.5, 0.82, () => {
        for (const u of [0.34, 0.5, 0.66]) pen.line(F.P(u, 0.86, 2.5), F.P(u, 0.86, 13), 2.2);
        windowsV(0.34, 0.66, 0.64, 4, 12, 2);
        F.box(0.3, 0.7, 0.64, 0.9, 13, 16, '#6E7A55', '#8A9A6A');
      }],
      // 오른쪽 별관 (가장 앞)
      [0.83, 0.72, () => {
        F.box(0.7, 0.94, 0.5, 0.9, 2.5, 18, WALL);
        windowsV(0.72, 0.92, 0.9, 6, 13, 2); windowsU(0.94, 0.54, 0.86, 6, 13, 2);
        F.pyramid(0.68, 0.96, 0.48, 0.92, 18, 13, ROOF);
      }],
      // 광장 가로등·나무
      [0.06, 0.96, () => { const p = F.P(0.06, 0.96, 2.5); pen.tree(p[0], p[1], 6, '#4E7B3E'); }],
      [0.96, 0.96, () => { const a = F.P(0.97, 0.96, 2.5), b = F.P(0.97, 0.96, 20); pen.line(a, b, 2); pen.circle(b[0], b[1], 3, '#F3D98A', 1.4); }],
    ]);
  },
};

export class BuildingArt {
  constructor(pen) { this.pen = pen; }
  // subject: { type, anchor, axis, size, throughTrack } — 실제 건물이든 미리보기든 같은 형태
  draw(subject, time) {
    const F = new LocalFrame(this.pen, subject.anchor, subject.size || 1, subject.axis || 'i', subject.throughTrack, subject.facing);
    DESIGNS[subject.type](F, this.pen, subject, time);
  }
  static subjectOf(b) {
    return { type: b.type, anchor: b.anchor, axis: b.axis, size: b.def.footprint || 1, throughTrack: b.anchor.hasTrack,
      facing: b.kind === 'producer' ? b.facing ?? null : null };
  }
}
