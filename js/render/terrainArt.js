// 지면·가장자리 단면·영토 경계·지형 장식. 잠긴 영토는 그리지 않는다 (미리보기 없음).
// 테마(THEMES)가 땅·물 색을 정하고, 지면 종류·자원별 장식은 전략 맵(GROUND_ART, RESOURCE_ART)으로 그린다 (OCP).
import { PALETTE } from '../core/config.js';
import { shade } from '../core/util.js';
import { iso } from './camera.js';
import { RESOURCE_ART } from './resourceArt.js';
import { GROUND_ART } from './obstacleArt.js';
import { Pen } from './pen.js';

const EDGE = 16;
const EDGES = [[[1, 0], [1, 1]], [[0, 1], [1, 1]], [[0, 0], [0, 1]], [[0, 0], [1, 0]]];
const CACHE_SCALES = [0.5, 1];
const CACHE_TOP = 64;   // 칸 위로 솟는 장식(바위산 등)을 위한 위쪽 여백
const CACHE_MAX = 140;  // 보관할 영토 그림 최대 수
const SAND = ['#D4C69C', '#CBBD92'];
const LAVA = '#C2553A';
const TAR = '#34302C';

export class TerrainArt {
  constructor(pen, world) {
    this.pen = pen; this.world = world; this.visible = () => true;
    this.cache = new Map(); this.cacheScale = 0; this.viewRect = null;
  }

  groundColor(t) {
    const th = t.territory.theme, odd = (t.i + t.j) % 2;
    if (t.ground === 'water') return odd ? shade(th.water, 0.03) : th.water;
    if (t.ground === 'lava') return odd ? shade(LAVA, 0.05) : LAVA;
    if (t.ground === 'tar') return odd ? shade(TAR, 0.06) : TAR;
    if (t.surface === 1) return SAND[odd];
    if (t.surface === 2) return odd ? '#BDB060' : '#B3A858';
    return th.land[odd];
  }

  // 지면 그리기. 멀리서 볼 때(화면 배율 ≤ 1)는 영토별로 미리 그려 둔 그림을 쓰고, 가까이서는 화면에 보이는 칸만 바로 그린다.
  drawGround(showGrid) {
    if (this.cacheScale) return this.drawCached();
    const tiles = this.world.tileList.filter(t => t.owned && this.visible(t));
    this.drawTiles(this.pen, tiles, showGrid);
  }

  // 칸 목록을 주어진 펜(화면 또는 캐시 캔버스)에 그린다: 흙 단면 → 바닥 → 물가 거품 → 바깥 테두리
  drawTiles(pen, tiles, showGrid) {
    const w = this.world, owned = t => t && t.owned;
    for (const t of tiles) {
      if (!owned(w.neighbor(t, 0))) pen.poly([iso(t.i + 1, t.j), iso(t.i + 1, t.j + 1), iso(t.i + 1, t.j + 1, -EDGE), iso(t.i + 1, t.j, -EDGE)], PALETTE.dirtDark, 2);
      if (!owned(w.neighbor(t, 1))) pen.poly([iso(t.i, t.j + 1), iso(t.i + 1, t.j + 1), iso(t.i + 1, t.j + 1, -EDGE), iso(t.i, t.j + 1, -EDGE)], PALETTE.dirt, 2);
    }
    for (const t of tiles) this.drawTileSurface(pen, t, showGrid);
    for (const t of tiles) if (t.ground === 'water') this.drawShore(pen, t);
    for (const t of tiles) for (let d = 0; d < 4; d++) {
      if (owned(w.neighbor(t, d))) continue;
      const [a, b] = EDGES[d];
      pen.line(iso(t.i + a[0], t.j + a[1]), iso(t.i + b[0], t.j + b[1]), 3);
    }
  }

  drawTileSurface(pen, t, showGrid) {
    pen.poly(pen.diamond(t.i, t.j), this.groundColor(t), showGrid ? 1 : 0, 'rgba(46,36,29,.12)');
    const [x, y] = iso(t.i + 0.5, t.j + 0.5), c = pen.ctx;
    if (t.ground === 'water' && !t.resource) {
      c.strokeStyle = 'rgba(230,240,236,.7)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x - 9, y);
      c.quadraticCurveTo(x - 4.5, y - 3, x, y); c.quadraticCurveTo(x + 4.5, y + 3, x + 9, y); c.stroke();
    } else if (t.ground === 'lava') {
      // 굳은 용암 껍질 판 사이로 빛나는 틈
      const P = (u, v) => iso(t.i + u, t.j + v);
      const plates = (t.i * 7 + t.j * 3) % 2 ? [[[0.15, 0.12], [0.55, 0.1], [0.5, 0.45], [0.18, 0.5]], [[0.62, 0.5], [0.9, 0.55], [0.85, 0.88], [0.55, 0.85]]]
        : [[[0.5, 0.12], [0.88, 0.18], [0.84, 0.48], [0.52, 0.42]], [[0.14, 0.55], [0.46, 0.58], [0.42, 0.9], [0.12, 0.86]]];
      for (const pl of plates) pen.poly(pl.map(([u, v]) => P(u, v)), '#5A3A30', 1.2, 'rgba(46,36,29,.6)');
      c.fillStyle = 'rgba(255,214,120,.55)'; c.beginPath(); c.arc(x + 4, y + 1, 2.2, 0, 7); c.fill();
      c.beginPath(); c.arc(x - 7, y - 3, 1.5, 0, 7); c.fill();
    } else if (t.ground === 'tar') {
      // 기름 웅덩이의 번들거리는 무늬
      c.strokeStyle = 'rgba(150,140,170,.45)'; c.lineWidth = 1.6; c.beginPath();
      c.ellipse(x - 3, y - 1, 8, 3, 0, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
      c.strokeStyle = 'rgba(190,170,120,.35)'; c.beginPath(); c.ellipse(x + 5, y + 3, 5, 2, 0, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
    } else if (t.surface === 2 && t.isLand && !t.resource) {
      c.strokeStyle = 'rgba(110,96,40,.35)'; c.lineWidth = 1.2;
      for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(x - 10 + k * 5, y - 5 + k * 2.5); c.lineTo(x + 2 + k * 5, y + 1 + k * 2.5); c.stroke(); }
    }
  }

  // 물가: 물 칸이 땅과 맞닿은 변에 흰 거품 선
  drawShore(pen, t) {
    for (let d = 0; d < 4; d++) {
      const n = this.world.neighbor(t, d);
      if (!n || !n.owned || n.ground === 'water') continue;
      const [a, b] = EDGES[d], m = 0.12, inA = [a[0] + (0.5 - a[0]) * m, a[1] + (0.5 - a[1]) * m], inB = [b[0] + (0.5 - b[0]) * m, b[1] + (0.5 - b[1]) * m];
      pen.line(iso(t.i + a[0], t.j + a[1]), iso(t.i + b[0], t.j + b[1]), 3, 'rgba(240,246,240,.9)');
      pen.line(iso(t.i + inA[0], t.j + inA[1]), iso(t.i + inB[0], t.j + inB[1]), 1.2, 'rgba(240,246,240,.55)');
    }
  }

  // ── 영토별 그림 캐시 ──
  // 화면 배율(줌 × 기기 픽셀 비)이 0.5 이하면 0.5배, 1 이하면 1배 해상도로 그린 영토 그림을 쓴다.
  // 장식(바위산·나무·자원)도 함께 굽기 때문에 멀리서 볼 때는 장식을 따로 그리지 않는다.
  cacheKey(T, scale) { return `${T.index}@${scale}`; }

  invalidate(T) { for (const s of CACHE_SCALES) this.cache.delete(this.cacheKey(T, s)); }

  invalidateAround(T) {
    this.invalidate(T);
    for (const U of this.world.territories) if (Math.abs(U.ti - T.ti) + Math.abs(U.tj - T.tj) === 1) this.invalidate(U);
  }

  territoryBounds(T) {
    const S = this.world.territorySize, i0 = T.ti * S, j0 = T.tj * S;
    const left = iso(i0, j0 + S)[0], right = iso(i0 + S, j0)[0], top = iso(i0, j0)[1] - CACHE_TOP, bottom = iso(i0 + S, j0 + S)[1] + EDGE + 6;
    return { x: left - 4, y: top, w: right - left + 8, h: bottom - top };
  }

  buildCache(T, scale) {
    const b = this.territoryBounds(T), canvas = document.createElement('canvas');
    canvas.width = Math.ceil(b.w * scale); canvas.height = Math.ceil(b.h * scale);
    const ctx = canvas.getContext('2d'), pen = new Pen(ctx);
    ctx.scale(scale, scale); ctx.translate(-b.x, -b.y); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    this.drawTiles(pen, T.tiles, false);
    const decos = T.tiles.filter(t => this.decorates(t)).sort((a, c) => a.i + a.j - (c.i + c.j));
    for (const t of decos) this.drawDecorationWith(pen, t);
    const entry = { canvas, b, used: 0 };
    this.cache.set(this.cacheKey(T, scale), entry);
    this.evict();
    return entry;
  }

  // 오래 안 쓴 캐시부터 버려 메모리를 묶어 둔다
  evict() {
    if (this.cache.size <= CACHE_MAX) return;
    const old = [...this.cache.entries()].sort((a, b) => a[1].used - b[1].used).slice(0, this.cache.size - CACHE_MAX);
    for (const [k] of old) this.cache.delete(k);
  }

  drawCached() {
    const ctx = this.pen.ctx, scale = this.cacheScale, view = this.viewRect;
    this.frame = (this.frame || 0) + 1;
    const list = this.world.territories.filter(T => T.owned).sort((a, c) => a.ti + a.tj - (c.ti + c.tj));
    for (const T of list) {
      const b = this.territoryBounds(T);
      if (view && (b.x > view.x1 || b.x + b.w < view.x0 || b.y > view.y1 || b.y + b.h < view.y0)) continue;
      const e = this.cache.get(this.cacheKey(T, scale)) || this.buildCache(T, scale);
      e.used = this.frame;
      ctx.drawImage(e.canvas, b.x, b.y, b.w, b.h);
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

  // 장식이 있는 칸인가 (화면에 따로 그릴지는 hasDecoration: 캐시를 쓰는 중이면 이미 구워져 있음)
  decorates(t) { return t.owned && !t.building && ((!!GROUND_ART[t.ground] && !t.hasTrack) || (!!t.resource && !t.hasTrack)); }
  hasDecoration(t) { return !this.cacheScale && this.decorates(t) && this.visible(t); }

  drawDecoration(t) { this.drawDecorationWith(this.pen, t); }

  drawDecorationWith(pen, t) {
    const [x, y] = iso(t.i + 0.5, t.j + 0.5), th = t.territory.theme;
    if (GROUND_ART[t.ground]) GROUND_ART[t.ground](pen, t, x, y, th);
    if (t.resource && RESOURCE_ART[t.resource]) RESOURCE_ART[t.resource](pen, t, x, y, th);
  }
}
