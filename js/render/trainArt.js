// 열차 그림: 진행 방향으로 회전하는 입체 박스. 건물·마을 안에 있는 부분은 가린다.
import { CARGO } from '../core/config.js';
import { shade } from '../core/util.js';
import { iso } from './camera.js';

const PART_SPACING = 0.5;

export class TrainArt {
  constructor(pen, world, routeSystem) { this.pen = pen; this.world = world; this.routes = routeSystem; }

  hidden(p) {
    const t = this.world.tileAt(Math.floor(p.x), Math.floor(p.y));
    if (!t || !t.building) return false;
    if (t.isHub) return true;
    const f = t.building.axis === 'i' ? p.x - t.i : p.y - t.j;
    return f > 0.12 && f < 0.88;
  }

  // 깊이 정렬용 조각 목록 반환
  parts(route, train) {
    const cars = train.carCargo(), out = [];
    for (let k = 0; k <= cars.length; k++) {
      const p = this.routes.pointAt(route, train.s - k * PART_SPACING);
      if (this.hidden(p)) continue;
      const m = Math.hypot(p.dx, p.dy) || 1, u = [p.dx / m, p.dy / m];
      out.push({ depth: p.x + p.y, draw: () => this.drawPart(k, [p.x, p.y], u, k ? cars[k - 1] : null, train.def) });
    }
    return out;
  }

  box(c, u, len, wid, h0, ht, color, top) {
    const n = [-u[1], u[0]];
    const pt = (a, b) => [c[0] + u[0] * a + n[0] * b, c[1] + u[1] * a + n[1] * b];
    const C = [pt(len / 2, wid / 2), pt(len / 2, -wid / 2), pt(-len / 2, -wid / 2), pt(-len / 2, wid / 2)];
    const N = [u, [-n[0], -n[1]], [-u[0], -u[1]], n];
    for (let k = 0; k < 4; k++) {
      const f = N[k];
      if (f[0] + f[1] <= 0.01) continue;
      const a = C[k], b = C[(k + 1) % 4];
      this.pen.poly([iso(a[0], a[1], h0), iso(b[0], b[1], h0), iso(b[0], b[1], h0 + ht), iso(a[0], a[1], h0 + ht)], shade(color, f[0] > f[1] ? -0.3 : -0.08), 1.5);
    }
    this.pen.poly(C.map(p => iso(p[0], p[1], h0 + ht)), top, 1.5);
  }

  // 종류마다 기관차 색·띠 색이 다르다 (def = TRAIN_TYPES 항목)
  drawPart(k, c, u, cargo, def) {
    const at = d => [c[0] + u[0] * d, c[1] + u[1] * d];
    if (k === 0) {
      const body = def.body, top = shade(def.body, 0.18);
      this.box(c, u, 0.46, 0.26, 1, 10, body, top);
      this.box(c, u, 0.46, 0.27, 6, 2, def.trim, shade(def.trim, 0.15));
      this.box(at(-0.14), u, 0.17, 0.27, 11, 7, body, shade(def.body, 0.1));
      this.box(at(0.1), u, 0.07, 0.07, 11, 8, '#2F2D33', '#C99A4A');
      this.box(at(0.235), u, 0.04, 0.28, 1, 5, '#B8402E', '#D0563E');
      return;
    }
    const wagon = shade(def.body, 0.12);
    this.box(c, u, 0.4, 0.26, 1, 4, wagon, shade(wagon, 0.15));
    if (cargo) { const col = CARGO[cargo].color; this.box(c, u, 0.34, 0.2, 5, 5, col, shade(col, 0.25)); }
    else this.box(c, u, 0.4, 0.26, 5, 3, '#A08E78', '#5A4636');
  }
}
