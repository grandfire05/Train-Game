// 프레임 그리기 순서와 지도 위 버튼(영토 해금) 판정만 책임진다. 각 레이어 그림은 전용 Art 클래스에 위임 (SRP).
import { PALETTE, CARGO, BUILDINGS } from '../core/config.js';
import { formatGold } from '../core/util.js';
import { iso } from './camera.js';
import { Pen } from './pen.js';
import { TerrainArt } from './terrainArt.js';
import { TrackArt } from './trackArt.js';
import { BuildingArt } from './buildingArt.js';
import { drawThemeBadge } from './themeIcons.js';
import { TrainArt } from './trainArt.js';

export class Renderer {
  constructor({ canvas, camera, game, view, effects, tutorial, onUnlock, onExplore }) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.camera = camera; this.game = game; this.view = view; this.onUnlock = onUnlock; this.onExplore = onExplore;
    this.effects = effects; this.tutorial = tutorial;
    this.pen = new Pen(this.ctx);
    this.terrain = new TerrainArt(this.pen, game.world);
    // 지형 그림 캐시 무효화: 건물이 자원 장식을 가리거나 드러낼 때, 영토가 열려 테두리가 바뀔 때
    const dirty = b => new Set(b.tiles.map(t => t.territory)).forEach(T => this.terrain.invalidate(T));
    game.events.on('building:built', dirty);
    game.events.on('building:removed', dirty);
    game.events.on('territory:unlocked', T => this.terrain.invalidateAround(T));
    game.events.on('block:explored', ({ bi, bj }) => game.world.blockTerritories(bi, bj).forEach(T => this.terrain.invalidateAround(T)));
    game.events.on('terrain:cleared', t => this.terrain.invalidateAround(t.territory));
    this.tracks = new TrackArt(this.pen, game.world, game.network);
    this.buildings = new BuildingArt(this.pen);
    this.trains = new TrainArt(this.pen, game.world, game.routes);
    this.buttons = [];
  }

  resize(w, h, dpr) { this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr); this.camera.resize(w, h, dpr); }

  // 화면 좌표 → 지도 위 버튼
  hitTest(sx, sy) {
    const [wx, wy] = this.camera.toWorld(sx, sy);
    return this.buttons.find(b => wx >= b.x && wx <= b.x + b.w && wy >= b.y && wy <= b.y + b.h) || null;
  }

  // 화면 밖 칸은 그리지 않는다 (72×72 맵 대응)
  visibleTest() {
    const cam = this.camera, [x0, y0] = cam.toWorld(0, 0), [x1, y1] = cam.toWorld(cam.width, cam.height), m = 90;
    return t => { const [x, y] = iso(t.i + 0.5, t.j + 0.5); return x > x0 - m && x < x1 + m && y > y0 - m && y < y1 + m * 1.5; };
  }

  draw(time) {
    const { ctx, pen, game, view } = this;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.sky; ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    this.camera.apply(ctx);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';

    const tool = view.tool;
    this.terrain.visible = this.visibleTest();
    // 멀리서 볼수록 미리 그려 둔 영토 그림 사용 (화면 배율 = 줌 × 기기 픽셀 비)
    const px = this.camera.zoom * this.camera.dpr;
    this.terrain.cacheScale = px <= 0.5 ? 0.5 : px <= 1 ? 1 : 0;
    const cam = this.camera, [x0, y0] = cam.toWorld(0, 0), [x1, y1] = cam.toWorld(cam.width, cam.height);
    this.terrain.viewRect = { x0, y0, x1, y1 };
    this.terrain.drawGround(tool.showsGrid);
    this.drawLockedOutlines();
    this.tracks.draw(game.routes.connectedRoutes, view.highlightedRoute(), game.routes.occupied);
    for (const [t] of this.effects.flashes) pen.poly(pen.diamond(t.i, t.j), `rgba(255,246,216,${0.75 * this.effects.flashAlpha(t)})`, 0);
    const sb = view.selectedBuilding();
    if (sb) for (const t of sb.tiles) pen.poly(pen.diamond(t.i, t.j), 'rgba(214,178,94,.35)', 3, PALETTE.gold);
    tool.drawUnder(pen);
    this.drawTutorialTiles(time);

    const objects = [];
    for (const t of game.world.tileList) if (this.terrain.hasDecoration(t)) objects.push({ depth: t.i + t.j + 1, draw: () => this.terrain.drawDecoration(t) });
    for (const b of game.registry.all()) {
      if (!b.anchor.owned) continue;
      const [ei, ej] = b.extent;
      objects.push({ depth: b.anchor.i + b.anchor.j + (ei + ej) / 2, draw: () => this.withSpawn(b, () => this.buildings.draw(BuildingArt.subjectOf(b), time)) });
    }
    const ghost = tool.ghost();
    if (ghost) objects.push({ depth: ghost.anchor.i + ghost.anchor.j + 1.001, draw: () => { ctx.globalAlpha = 0.7; this.buildings.draw(ghost, time); ctx.globalAlpha = 1; } });
    for (const r of game.routes.connectedRoutes) for (const tr of r.trains) objects.push(...this.trains.parts(r, tr));
    objects.sort((a, b) => a.depth - b.depth);
    for (const o of objects) o.draw();
    this.drawNight();

    for (const b of game.registry.all()) if (b.anchor.owned) this.drawStatus(b);
    tool.drawOver(pen);
    // 지도 위 버튼(해금·개척)은 밤에만, 휴대폰을 든 '보기 모드'에서는 숨김
    this.buttons = [];
    if (!this.hideMapButtons()) { this.drawUnlockButtons(); this.drawExploreButtons(); }
    if (this.preview) this.drawThemeLabels();
    this.effects.draw(pen);
    this.drawTutorialArrow();
  }

  // 밤: 지도 전체를 푸르스름하게. 낮 끝 15%는 노을로 서서히 어두워지고, 아침에는 빠르게 밝아진다
  drawNight() {
    const c = this.game.cycle;
    if (!c || this.preview) return;
    let a = 0, tint = '22,30,64';
    if (c.isNight) a = 0.34;
    else if (c.progress > 0.85) { const k = (c.progress - 0.85) / 0.15; a = 0.34 * k; tint = k < 0.5 ? '120,60,40' : '22,30,64'; }
    if (this.dawn > 0) { a = Math.max(a, 0.34 * this.dawn); this.dawn = Math.max(0, this.dawn - 0.03); }
    if (a <= 0.001) return;
    const ctx = this.ctx;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = `rgba(${tint},${a})`; ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.restore();
  }

  // 건물 등장: 바닥 중심 기준으로 튀어 오르며 커짐
  withSpawn(b, draw) {
    const s = this.effects.spawnScale(b);
    if (s === 1) return draw();
    const [gx, gy] = iso(...b.center), c = this.ctx;
    c.save(); c.translate(gx, gy); c.scale(s, s); c.translate(-gx, -gy); draw(); c.restore();
  }

  pulse() { return 0.5 + 0.5 * Math.sin(this.effects.now * 5); }

  drawTutorialTiles() {
    const tiles = this.tutorial.highlightTiles();
    if (!tiles.length) return;
    const a = this.pulse(), set = new Set(tiles), T = tiles[0].territory;
    // 스포트라이트: 해야 할 칸만 밝게, 나머지 시작 영토는 살짝 어둡게
    for (const t of T.tiles) if (!set.has(t) && !t.isHub) this.pen.poly(this.pen.diamond(t.i, t.j), 'rgba(30,24,19,.32)', 0);
    for (const t of tiles) this.pen.poly(this.pen.diamond(t.i, t.j), `rgba(255,232,150,${0.25 + 0.3 * a})`, 3, `rgba(255,214,90,${0.6 + 0.4 * a})`);
    if (this.tutorial.step.map === 'path') this.drawGuideLine();
  }

  // 선로 안내선: 아직 잇지 않은 구간을 흐르는 점선 + 방향 화살표
  drawGuideLine() {
    const tut = this.tutorial, p = tut.pathTiles, c = this.ctx, start = p.indexOf(tut.nextPathTile());
    const pts = p.slice(Math.max(0, start)).map(t => iso(t.i + 0.5, t.j + 0.5));
    if (pts.length < 2) return;
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    c.setLineDash([10, 12]); c.lineDashOffset = -this.effects.now * 40;
    c.lineWidth = 6; c.strokeStyle = 'rgba(46,36,29,.55)';
    c.beginPath(); pts.forEach((q, k) => (k ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.stroke();
    c.lineWidth = 3.5; c.strokeStyle = 'rgba(255,240,190,.95)'; c.stroke();
    c.restore();
    for (let k = 0; k + 1 < Math.min(pts.length, 6); k++) {
      const [x1, y1] = pts[k], [x2, y2] = pts[k + 1], mx = (x1 + x2) / 2, my = (y1 + y2) / 2, ang = Math.atan2(y2 - y1, x2 - x1);
      c.save(); c.translate(mx, my); c.rotate(ang);
      c.beginPath(); c.moveTo(7, 0); c.lineTo(-5, -6); c.lineTo(-5, 6); c.closePath();
      c.fillStyle = '#FFE9A8'; c.fill(); c.lineWidth = 2; c.strokeStyle = PALETTE.ink; c.stroke(); c.restore();
    }
  }

  drawTutorialArrow() {
    const tiles = this.tutorial.highlightTiles();
    if (!tiles.length) return;
    const path = this.tutorial.step.map === 'path', t = path ? this.tutorial.nextPathTile() : tiles[0];
    const fresh = path && t === this.tutorial.pathTiles[0];
    const bob = Math.sin(this.effects.now * 6) * 6, [x, y] = iso(t.i + 0.5, t.j + 0.5, 70 + bob);
    this.pen.poly([[x - 14, y - 16], [x + 14, y - 16], [x, y + 6]], PALETTE.gold, 2.5);
    this.pen.label(path ? (fresh ? '여기서 끌기 시작' : '여기서 이어 그리기') : ({ route: '선로 클릭!' }[this.tutorial.step.map] || '여기를 클릭!'), x, y - 32, 16);
  }

  // 달리는 열차 굴뚝 연기
  emitSmoke(dt) {
    for (const r of this.game.routes.connectedRoutes) for (const tr of r.trains) {
      if (tr.waiting || Math.random() > dt * 7) continue;
      const p = this.game.routes.pointAt(r, tr.s);
      if (this.trains.hidden(p)) continue;
      const m = Math.hypot(p.dx, p.dy) || 1, [x, y] = iso(p.x + p.dx / m * 0.1, p.y + p.dy / m * 0.1, 22);
      this.effects.smoke(x, y);
    }
  }

  drawStatus(b) {
    const pen = this.pen, z = this.camera.zoom;
    const [x, y] = iso(...b.center);
    if (b.kind === 'city') {
      if (z < 0.75) return;
      // 이름판은 광장 앞쪽 아래에 (시계탑을 가리지 않게)
      pen.pill(`${b.name} Lv${b.cityLevel + 1}`, x, y + 46, { size: 13, fill: PALETTE.cream, color: PALETTE.ink });
      const fav = b.favorites();
      if (fav.length) pen.label('★ ' + fav.map(k => CARGO[k].name).join(' · '), x, y + 66, 11, PALETTE.red);
      return;
    }
    if (b.kind === 'depot') {
      pen.meter(x, y - 50, b.total / b.capacity(), PALETTE.gold);
      if (z >= 0.75) pen.label(`${b.total}/${b.capacity()}`, x, y - 64, 11);
      if (!this.game.world.linkedInto(b.tiles)) {
        pen.circle(x + 26, y - 40, 7.5, PALETTE.bad, 2); pen.label('!', x + 26, y - 40, 12, PALETTE.cream, PALETTE.bad);
      }
      return;
    }
    // 어느 테마 건물인지 왼쪽 위 배지로
    drawThemeBadge(this.ctx, BUILDINGS[b.type].theme || 'forest', x - 30, y - 57, 8.5);
    if (b.kind === 'producer') {
      pen.meter(x, y - 54, b.stock / b.capacity(), PALETTE.gold);
      if (!b.connected) { pen.circle(x + 18, y - 40, 7.5, PALETTE.bad, 2); pen.label('!', x + 18, y - 40, 12, PALETTE.cream, PALETTE.bad); }
    } else {
      pen.meter(x, y - 61, b.inputFill(), '#A8A4AA');
      pen.meter(x, y - 54, b.output / b.capacity(), PALETTE.gold);
    }
    if (z > 1.05) pen.label(b.name + (b.level ? ` +${b.level}` : ''), x, y + 14, 11);
  }

  // 미리보기: 테마 구역 경계와 이름 (확대 정도와 상관없이 읽히는 크기)
  drawThemeLabels() {
    const w = this.game.world, B = w.territorySize * 3, z = this.camera.zoom, c = this.ctx;
    c.save(); c.setLineDash([14 / z, 10 / z]); c.lineWidth = 2.2 / z; c.strokeStyle = 'rgba(46,36,29,.55)';
    for (let k = 1; k < 3; k++) {
      c.beginPath(); c.moveTo(...iso(k * B, 0)); c.lineTo(...iso(k * B, w.size)); c.stroke();
      c.beginPath(); c.moveTo(...iso(0, k * B)); c.lineTo(...iso(w.size, k * B)); c.stroke();
    }
    c.restore();
    for (let bj = 0; bj < 3; bj++) for (let bi = 0; bi < 3; bi++) {
      const T = w.territories.find(x => x.ti === bi * 3 + 1 && x.tj === bj * 3 + 1);
      if (!T.explored) continue;
      const [x, y] = iso(bi * B + B / 2, bj * B + B / 2);
      this.pen.pill(T.name, x, y - 40 / z, { size: Math.max(14, 17 / z), fill: PALETTE.cream, color: PALETTE.ink });
    }
  }

  drawLockedOutlines() {
    const { world } = this.game;
    for (const T of world.territories) if (world.isAdjacentToOwned(T)) this.terrain.drawLockedOutline(T);
  }

  hideMapButtons() { const c = document.body.classList; return (this.game.cycle && this.game.cycle.isDay) || c.contains('phone-open') || c.contains('viewer'); }

  // 새 구역 개척: 다 사 둔 구역과 맞닿은 빈 구역 가운데에 버튼 + 구역 점선
  drawExploreButtons() {
    const { world, expansion } = this.game;
    if (!expansion) return;
    const B = world.territorySize * 3, c = this.ctx, t = performance.now() / 1000;
    for (const { bi, bj } of expansion.options()) {
      const pts = [iso(bi * B, bj * B), iso((bi + 1) * B, bj * B), iso((bi + 1) * B, (bj + 1) * B), iso(bi * B, (bj + 1) * B)];
      c.save(); c.setLineDash([18, 12]); c.lineDashOffset = -t * 20; c.lineWidth = 4; c.strokeStyle = 'rgba(255,240,200,.85)';
      c.fillStyle = 'rgba(255,240,200,.08)';
      c.beginPath(); pts.forEach((p, k) => (k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fill(); c.stroke(); c.restore();
      const [x, y] = iso(bi * B + B / 2, bj * B + B / 2);
      const hovered = this.view.hoverButton && this.view.hoverButton.block && this.view.hoverButton.block.bi === bi && this.view.hoverButton.block.bj === bj;
      const size = Math.max(20, 19 / this.camera.zoom);
      const rect = this.pen.pill(`🧭 ${expansion.direction(bi, bj)}으로 개척하기`, x, y, { size, fill: hovered ? '#F2D78A' : PALETTE.gold, color: PALETTE.ink });
      this.buttons.push({ ...rect, block: { bi, bj }, action: () => this.onExplore(bi, bj),
        tip: { title: '새 구역 개척', lines: ['클릭: 이 방향에 만들 지형을 골라요', '고른 지형의 땅은 한 칸씩 사서 넓혀요'], tone: 'good' } });
    }
  }

  drawUnlockButtons() {
    const { world, territories, wallet } = this.game;
    const S = world.territorySize;
    this.buttons = [];
    for (const T of world.territories) {
      if (!world.isAdjacentToOwned(T)) continue;
      const cost = territories.cost(T), afford = wallet.canAfford(cost);
      const [x, y] = iso(T.ti * S + S / 2, T.tj * S + S / 2);
      const hovered = this.view.hoverButton && this.view.hoverButton.T === T;
      const rect = this.pen.pill(`＋ 해금 ${formatGold(cost)}G`, x, y, { size: Math.max(15, 15 / this.camera.zoom), fill: afford ? (hovered ? '#E6C778' : PALETTE.gold) : '#8A7C6A', color: PALETTE.ink });
      this.buttons.push({ ...rect, T, action: () => this.onUnlock(T),
        tip: { title: '새 영토 해금', lines: [afford ? `클릭: ${formatGold(cost)}G로 해금` : `골드가 부족해요 (${formatGold(cost)}G)`, '어떤 땅인지는 해금해야 보여요'], tone: afford ? 'good' : 'bad' } });
    }
  }
}
