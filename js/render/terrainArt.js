// 지면·가장자리 단면·영토 경계·지형 장식. 잠긴 영토는 그리지 않는다 (미리보기 없음).
import { PALETTE } from '../core/config.js';
import { shade } from '../core/util.js';
import { iso } from './camera.js';

const EDGE = 16;

export class TerrainArt {
  constructor(pen, world) { this.pen = pen; this.world = world; }

  groundColor(t) {
    if (t.ground === 'water') return PALETTE.water;
    const c = t.territory.color;
    return (t.i + t.j) % 2 ? shade(c, 0.035) : c;
  }

  drawGround(showGrid) {
    const pen = this.pen, w = this.world, owned = t => t && t.owned;
    for (const t of w.tileList) {
      if (!t.owned) continue;
      if (!owned(w.neighbor(t, 0))) pen.poly([iso(t.i + 1, t.j), iso(t.i + 1, t.j + 1), iso(t.i + 1, t.j + 1, -EDGE), iso(t.i + 1, t.j, -EDGE)], PALETTE.dirtDark, 2);
      if (!owned(w.neighbor(t, 1))) pen.poly([iso(t.i, t.j + 1), iso(t.i + 1, t.j + 1), iso(t.i + 1, t.j + 1, -EDGE), iso(t.i, t.j + 1, -EDGE)], PALETTE.dirt, 2);
    }
    for (const t of w.tileList) {
      if (!t.owned) continue;
      pen.poly(pen.diamond(t.i, t.j), this.groundColor(t), showGrid ? 1 : 0, 'rgba(46,36,29,.12)');
      if (t.ground === 'water') {
        const [x, y] = iso(t.i + 0.5, t.j + 0.5), c = pen.ctx;
        c.strokeStyle = 'rgba(230,240,236,.7)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x - 9, y);
        c.quadraticCurveTo(x - 4.5, y - 3, x, y); c.quadraticCurveTo(x + 4.5, y + 3, x + 9, y); c.stroke();
      }
    }
    const edges = [[[1, 0], [1, 1]], [[0, 1], [1, 1]], [[0, 0], [0, 1]], [[0, 0], [1, 0]]];
    for (const t of w.tileList) {
      if (!t.owned) continue;
      for (let d = 0; d < 4; d++) {
        if (owned(w.neighbor(t, d))) continue;
        const [a, b] = edges[d];
        pen.line(iso(t.i + a[0], t.j + a[1]), iso(t.i + b[0], t.j + b[1]), 3);
      }
    }
  }

  // 해금 가능한 영토: 흰 점선 테두리
  drawLockedOutline(T) {
    const S = this.world.territorySize, i0 = T.ti * S, j0 = T.tj * S, c = this.pen.ctx;
    const pts = [iso(i0, j0), iso(i0 + S, j0), iso(i0 + S, j0 + S), iso(i0, j0 + S)];
    c.save(); c.setLineDash([10, 8]); c.lineWidth = 2.5; c.strokeStyle = PALETTE.locked;
    c.beginPath(); pts.forEach((p, k) => (k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.stroke();
    c.restore();
  }

  hasDecoration(t) { return t.owned && !t.building && (t.ground === 'rock' || t.ground === 'dense' || (t.resource && !t.hasTrack)); }

  drawDecoration(t) {
    const pen = this.pen, [x, y] = iso(t.i + 0.5, t.j + 0.5);
    if (t.ground === 'rock') {
      const apex = iso(t.i + 0.5, t.j + 0.5, 30);
      const L = iso(t.i + 0.06, t.j + 0.94), T = iso(t.i + 0.06, t.j + 0.06), R = iso(t.i + 0.94, t.j + 0.06), B = iso(t.i + 0.94, t.j + 0.94);
      pen.poly([L, T, apex], '#B3A48C'); pen.poly([T, R, apex], '#A89880'); pen.poly([L, B, apex], '#9A8A74'); pen.poly([B, R, apex], '#7A6C5A');
      const toward = (p, k) => [apex[0] + (p[0] - apex[0]) * k, apex[1] + (p[1] - apex[1]) * k];
      pen.poly([apex, toward(L, 0.35), toward(B, 0.3), toward(R, 0.35)], '#F4EEE2', 1.5);
    } else if (t.ground === 'dense') {
      pen.tree(x - 9, y - 1, 7.5, '#2F5A2E'); pen.tree(x + 9, y, 7.5, '#2F5A2E'); pen.tree(x, y + 6, 8, '#3F6B3A');
    } else if (t.resource === 'ore') {
      pen.rock(x - 7, y + 1, 5); pen.rock(x + 6, y + 3, 6); pen.rock(x - 1, y - 4, 4.5); pen.circle(x - 1, y - 8, 1.6, PALETTE.gold, 0);
    } else if (t.resource === 'wood') {
      pen.tree(x - 8, y + 1, 6.5, '#4E7B3E'); pen.tree(x + 8, y + 3, 6.5, '#3F6B3A');
    }
  }
}
