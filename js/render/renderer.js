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
  constructor({ canvas, camera, game, view, effects, tutorial, onUnlock }) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.camera = camera; this.game = game; this.view = view; this.onUnlock = onUnlock;
    this.effects = effects; this.tutorial = tutorial;
    this.pen = new Pen(this.ctx);
    this.terrain = new TerrainArt(this.pen, game.world);
    // 지형 그림 캐시 무효화: 건물이 자원 장식을 가리거나 드러낼 때, 영토가 열려 테두리가 바뀔 때
    const dirty = b => new Set(b.tiles.map(t => t.territory)).forEach(T => this.terrain.invalidate(T));
    game.events.on('building:built', dirty);
    game.events.on('building:removed', dirty);
    game.events.on('territory:unlocked', T => this.terrain.invalidateAround(T));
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

    for (const b of game.registry.all()) if (b.anchor.owned) this.drawStatus(b);
    tool.drawOver(pen);
    this.drawUnlockButtons();
    if (this.preview) this.drawThemeLabels();
    this.effects.draw(pen);
    this.drawTutorialArrow();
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
    const a = this.pulse();
    for (const t of tiles) this.pen.poly(this.pen.diamond(t.i, t.j), `rgba(255,232,150,${0.25 + 0.3 * a})`, 3, `rgba(255,214,90,${0.6 + 0.4 * a})`);
  }

  drawTutorialArrow() {
    const tiles = this.tutorial.highlightTiles();
    if (!tiles.length) return;
    const t = this.tutorial.step.map === 'path' ? this.tutorial.pathStart() : tiles[0];
    const bob = Math.sin(this.effects.now * 6) * 6, [x, y] = iso(t.i + 0.5, t.j + 0.5, 70 + bob);
    this.pen.poly([[x - 12, y - 14], [x + 12, y - 14], [x, y + 6]], PALETTE.gold, 2.5);
    this.pen.label({ path: '여기서 시작', route: '선로 클릭!' }[this.tutorial.step.map] || '여기!', x, y - 28, 14);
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
      const [x, y] = iso(bi * B + B / 2, bj * B + B / 2);
      this.pen.pill(T.name, x, y - 40 / z, { size: Math.max(14, 17 / z), fill: PALETTE.cream, color: PALETTE.ink });
    }
  }

  drawLockedOutlines() {
    const { world } = this.game;
    for (const T of world.territories) if (world.isAdjacentToOwned(T)) this.terrain.drawLockedOutline(T);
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
      const rect = this.pen.pill(`＋ 해금 ${formatGold(cost)}G`, x, y, { size: 15, fill: afford ? (hovered ? '#E6C778' : PALETTE.gold) : '#8A7C6A', color: PALETTE.ink });
      this.buttons.push({ ...rect, T, action: () => this.onUnlock(T),
        tip: { title: '새 영토 해금', lines: [afford ? `클릭: ${formatGold(cost)}G로 해금` : `골드가 부족해요 (${formatGold(cost)}G)`, '어떤 땅인지는 해금해야 보여요'], tone: afford ? 'good' : 'bad' } });
    }
  }
}
