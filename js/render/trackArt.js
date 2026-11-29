// 선로 그림: 칸마다 연결 모양(직선·커브·갈림길·교차로·막다른 길)을 조각으로 만들어 캐시한다.
// 선로망이 바뀔 때만 다시 계산. 노선 진행 방향 화살표와 교차로 신호등도 그린다.
import { PALETTE, GROUNDS } from '../core/config.js';
import { makeSegment, pointOnSegment } from '../model/geometry.js';
import { opposite } from '../world/world.js';
import { iso } from './camera.js';

function normal(p) { const m = Math.hypot(p.dx, p.dy) || 1; return [-p.dy / m, p.dx / m]; }

function pieceShapes(tile) {
  const dirs = tile.dirs(), segs = [];
  if (dirs.length === 1) { segs.push(makeSegment(tile, opposite(dirs[0]), null)); return { segs, deadEnd: true }; }
  if (dirs.length === 2) { segs.push(makeSegment(tile, opposite(dirs[0]), dirs[1])); return { segs }; }
  // 3·4방향: 마주 보는 쌍은 직선, 나머지 한 방향은 양쪽으로 갈라지는 커브
  const pairs = [[0, 2], [1, 3]].filter(([a, b]) => tile.hasLink(a) && tile.hasLink(b));
  for (const [a, b] of pairs) segs.push(makeSegment(tile, opposite(a), b));
  if (dirs.length === 3) {
    const branch = dirs.find(d => !pairs.some(p => p.includes(d)));
    for (const d of pairs[0]) segs.push(makeSegment(tile, opposite(branch), d));
  }
  return { segs };
}

function ribbonOf(g) {
  const m = g.straight ? 1 : 8, pts = [];
  for (let q = 0; q <= m; q++) pts.push(pointOnSegment(g, q / m));
  const stretch = (p, sg) => { const l = Math.hypot(p.dx, p.dy) || 1; return { ...p, x: p.x + sg * p.dx / l * 0.02, y: p.y + sg * p.dy / l * 0.02 }; };
  pts[0] = stretch(pts[0], -1); pts[m] = stretch(pts[m], 1);
  const offset = o => pts.map(p => { const n = normal(p); return iso(p.x + n[0] * o, p.y + n[1] * o); });
  const band = o => offset(o).concat(offset(-o).reverse());
  const ties = (g.half ? [0.25, 0.75] : g.straight ? [0.125, 0.375, 0.625, 0.875] : [1 / 6, 0.5, 5 / 6]).map(u => {
    const p = pointOnSegment(g, u), n = normal(p);
    return [iso(p.x + n[0] * 0.14, p.y + n[1] * 0.14), iso(p.x - n[0] * 0.14, p.y - n[1] * 0.14)];
  });
  return { edge: band(0.215), bed: band(0.19), glow: band(0.34), deck: band(0.3), sideA: offset(0.3), sideB: offset(-0.3), railA: offset(0.075), railB: offset(-0.075), ties };
}

export class TrackArt {
  constructor(pen, world, network) { this.pen = pen; this.world = world; this.network = network; this.version = -1; this.tiles = new Map(); this.arrowCache = new Map(); }

  rebuild() {
    this.tiles.clear();
    for (const t of this.world.tileList) {
      if (!t.hasTrack || !t.owned) continue;
      const { segs, deadEnd } = pieceShapes(t);
      const pass = !t.isLand && GROUNDS[t.ground].pass ? GROUNDS[t.ground].pass.style : null;
      this.tiles.set(t, { pieces: segs.map(ribbonOf), deadEnd, pass });
    }
    this.version = this.network.version;
    this.arrowCache.clear();
  }

  // 방해 지형 위 선로 밑받침: 철교·나무 받침·내열 교량(다리), 터널(돌 벽), 벌채·모래막이(바닥 길)
  drawPassages(all) {
    const pen = this.pen, ctx = pen.ctx;
    const STYLE = {
      bridge: { deck: '#8A6A4A', side: '#3A2E24' }, trestle: { deck: '#7A5A3A', side: '#2E241D' }, steel: { deck: '#5E6470', side: '#2F2D33' },
      tunnel: { deck: '#6E6A66', side: '#3E3A38' }, cut: { deck: '#9C8B66' }, fence: { deck: '#D9C89A', side: '#8A6A4A' },
    };
    for (const e of all) {
      const st = e.pass && STYLE[e.pass];
      if (!st) continue;
      for (const p of e.pieces) {
        pen.poly(p.deck, st.deck, 1.5);
        if (!st.side) continue;
        ctx.lineCap = 'round';
        for (const side of [p.sideA, p.sideB]) {
          ctx.beginPath(); side.forEach((q, k) => (k ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
          ctx.lineWidth = e.pass === 'tunnel' ? 4 : 2.2; ctx.strokeStyle = st.side; ctx.stroke();
          // 난간 기둥 (다리) · 울타리 말뚝 (모래막이)
          if (e.pass !== 'tunnel') for (const q of [side[0], side[side.length - 1]]) { ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.lineTo(q[0], q[1] - 6); ctx.lineWidth = 2; ctx.stroke(); }
        }
      }
    }
  }

  arrows(route) {
    if (!route.trip) return [];
    if (this.arrowCache.has(route.trip)) return this.arrowCache.get(route.trip);
    const { tiles, segs } = route.trip, count = new Map();
    tiles.forEach(t => count.set(t, (count.get(t) || 0) + 1));
    const out = [];
    let n = 0;
    tiles.forEach((t, k) => {
      if (t.isHub || count.get(t) > 1 || segs[k].half || t.isCrossing) return;
      if (n++ % 3) return;
      const p = pointOnSegment(segs[k], 0.5), l = Math.hypot(p.dx, p.dy) || 1;
      out.push([iso(p.x, p.y), iso(p.x + p.dx / l * 0.1, p.y + p.dy / l * 0.1)]);
    });
    this.arrowCache.set(route.trip, out);
    return out;
  }

  draw(routes, highlighted, occupied) {
    if (this.version !== this.network.version) this.rebuild();
    const pen = this.pen, ctx = pen.ctx, all = [...this.tiles.values()];
    if (highlighted) for (const t of highlighted.tiles) { const e = this.tiles.get(t); if (e) for (const p of e.pieces) pen.poly(p.glow, 'rgba(214,178,94,.55)', 0); }
    this.drawPassages(all);
    for (const e of all) for (const p of e.pieces) pen.poly(p.edge, PALETTE.ink, 0);
    for (const e of all) for (const p of e.pieces) pen.poly(p.bed, PALETTE.ballast, 0);
    ctx.lineCap = 'butt'; ctx.beginPath();
    for (const e of all) for (const p of e.pieces) for (const [a, b] of p.ties) { ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }
    ctx.lineWidth = 2.6; ctx.strokeStyle = PALETTE.sleeper; ctx.stroke(); ctx.lineCap = 'round';
    for (const [w, color] of [[2, PALETTE.rail], [0.7, PALETTE.railShine]]) {
      ctx.beginPath();
      for (const e of all) for (const p of e.pieces) for (const rail of [p.railA, p.railB]) rail.forEach((q, k) => (k ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
      ctx.lineWidth = w; ctx.strokeStyle = color; ctx.stroke();
    }
    for (const [t, e] of this.tiles) if (e.deadEnd) pen.box(t.i + 0.4, t.j + 0.4, t.i + 0.6, t.j + 0.6, 0, 7, PALETTE.red, PALETTE.cream);
    for (const r of routes) for (const [a, b] of this.arrows(r)) {
      ctx.save(); ctx.translate(a[0], a[1]); ctx.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]));
      pen.poly([[5, 0], [-3, -4], [-1, 0], [-3, 4]], PALETTE.cream, 1.2); ctx.restore();
    }
    // 교차로 신호등
    for (const t of this.tiles.keys()) {
      if (!t.isCrossing) continue;
      const base = iso(t.i + 0.92, t.j + 0.08), top = iso(t.i + 0.92, t.j + 0.08, 16);
      pen.line(base, top, 2.2);
      pen.circle(top[0], top[1] - 3, 3.6, occupied.has(t) ? '#C8604E' : '#6FA85A', 1.4);
    }
  }
}
