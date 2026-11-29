// 화면 ↔ 월드(아이소 투영 전) 좌표 변환과 확대/이동.
import { TILE } from '../core/config.js';
import { clamp } from '../core/util.js';

export const iso = (i, j, h = 0) => [(i - j) * TILE.HW, (i + j) * TILE.HH - h];

export class Camera {
  constructor() { this.x = 0; this.y = 0; this.zoom = 1.15; this.minZoom = 0.45; this.maxZoom = 3; this.width = 0; this.height = 0; this.dpr = 1; }
  resize(w, h, dpr) { this.width = w; this.height = h; this.dpr = dpr; }
  toWorld(sx, sy) { return [(sx - this.width / 2) / this.zoom + this.x, (sy - this.height / 2) / this.zoom + this.y]; }
  toScreen(wx, wy) { return [(wx - this.x) * this.zoom + this.width / 2, (wy - this.y) * this.zoom + this.height / 2]; }
  toPlane(sx, sy) {
    const [wx, wy] = this.toWorld(sx, sy);
    return [(wx / TILE.HW + wy / TILE.HH) / 2, (wy / TILE.HH - wx / TILE.HW) / 2];
  }
  panBy(dx, dy) { this.x -= dx / this.zoom; this.y -= dy / this.zoom; }
  zoomAt(sx, sy, factor) {
    const [wx, wy] = this.toWorld(sx, sy);
    this.zoom = clamp(this.zoom * factor, this.minZoom, this.maxZoom);
    this.x = wx - (sx - this.width / 2) / this.zoom;
    this.y = wy - (sy - this.height / 2) / this.zoom;
  }
  centerOn(i, j) { [this.x, this.y] = iso(i, j); }
  apply(ctx) {
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.translate(this.width / 2, this.height / 2);
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-this.x, -this.y);
  }
}
