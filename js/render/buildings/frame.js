// 건물 로컬 좌표계 (u = 선로 방향, v = 선로를 가로지르는 방향, 0~1)
import { PALETTE } from '../../core/config.js';
import { D4, shade } from '../../core/util.js';
import { iso } from '../camera.js';
import { drawTown, townVariant, winV } from '../townArt.js';

export class LocalFrame {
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
