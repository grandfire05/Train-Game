// 도구 = 상태 패턴. 각 도구는 같은 인터페이스(Tool)를 구현하고, 입력 컨트롤러는 현재 도구에 위임만 한다 (LSP, OCP).
import { BUILDINGS, PALETTE, TRAIN_TYPES, RESOURCES, GROUNDS, extentOf } from '../core/config.js';
import { formatGold } from '../core/util.js';
import { iso } from '../render/camera.js';

export class Tool {
  constructor(ctx) { this.ctx = ctx; } // ctx: { game, commands, view, notify, camera }
  get id() { return 'tool'; }
  get showsGrid() { return false; }
  activate() {}
  deactivate() {}
  pointerDown(tile, plane) { return false; }   // true면 지도 이동 대신 도구가 드래그를 소비
  pointerMove(tile, plane) {}
  pointerUp(tile, plane) {}
  click(tile) {}
  cancel() { return false; }
  cursor() { return 'crosshair'; }
  ghost() { return null; }
  highlightRoute() { return null; }
  drawUnder(pen) { const h = this.ctx.view.hover; if (h && h.owned) pen.poly(pen.diamond(h.i, h.j), null, 2.5, '#FFF7E0'); }
  drawOver(pen) {}
  tooltip(tile) { return null; }
}

// 막힌 칸 표시: 옅은 붉은 칠 + 빗금 (칸 모양으로 잘라 그림)
function drawBlocked(pen, t) {
  const c = pen.ctx, d = pen.diamond(t.i, t.j);
  c.save();
  c.beginPath(); d.forEach((p, k) => (k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath();
  c.fillStyle = 'rgba(190,80,64,.26)'; c.fill(); c.clip();
  c.beginPath();
  const [x0, y0] = d[0];
  for (let k = -64; k <= 64; k += 9) { c.moveTo(x0 + k - 20, y0 - 4); c.lineTo(x0 + k + 20, y0 + 36); }
  c.lineWidth = 2.2; c.strokeStyle = 'rgba(150,52,40,.62)'; c.stroke();
  c.restore();
}
function drawCross(pen, x, y, r = 5) {
  pen.line([x - r, y - r * 0.6], [x + r, y + r * 0.6], 4.5, PALETTE.ink);
  pen.line([x - r, y + r * 0.6], [x + r, y - r * 0.6], 4.5, PALETTE.ink);
  pen.line([x - r, y - r * 0.6], [x + r, y + r * 0.6], 2.4, PALETTE.bad);
  pen.line([x - r, y + r * 0.6], [x + r, y - r * 0.6], 2.4, PALETTE.bad);
}


export class SelectTool extends Tool {
  get id() { return 'select'; }
  click(tile) {
    const v = this.ctx.view;
    if (!tile || !tile.owned) return v.select(null);
    if (tile.building) return v.select({ kind: 'building', ref: tile.building });
    if (tile.route && tile.route.connected) return v.select({ kind: 'route', ref: tile.route });
    v.select(null);
  }
  highlightRoute() { const h = this.ctx.view.hover; return h && h.route && h.route.connected && !h.building ? h.route : null; }
  tooltip(t) {
    if (!t || !t.owned) return null;
    if (t.building) return { title: t.building.name, lines: ['클릭해서 자세히 보기'] };
    if (t.isCrossing) return { title: '교차로', lines: ['다른 열차가 지나가는 동안 기다려요'] };
    if (t.route) return t.route.connected ? { title: `${t.route.kindLabel} 노선`, lines: ['클릭해서 열차·방향·화물 설정'] } : { title: '마을과 끊긴 선로', lines: ['마을까지 이어야 열차가 다녀요'], tone: 'warn' };
    if (t.resource) {
      const r = RESOURCES[t.resource], b = Object.values(BUILDINGS).find(d => d.resource === t.resource);
      return { title: `${r.name} 자원`, lines: [b ? `${b.name}을(를) 짓고 옆으로 선로를 지나가게 하세요` : '이 자원을 쓰는 건물은 다음 업데이트에 추가돼요'] };
    }
    if (!t.isLand) return { title: GROUNDS[t.ground].name, lines: ['지나갈 수 없어요'] };
    if (t.surface === 1) return { title: '모래사장', lines: [t.territory.name] };
    return null;
  }
}

export class TrackTool extends Tool {
  get id() { return 'track'; }
  get showsGrid() { return true; }
  get planner() { return this.ctx.game.planner; }
  deactivate() { this.planner.reset(); }
  pointerDown(tile) {
    if (!tile) return false;
    if (!this.planner.begin(tile)) this.ctx.notify(tile.owned ? '여기서는 선로를 시작할 수 없어요' : '잠긴 영토예요', 'bad');
    return true;
  }
  pointerMove(tile) { if (this.planner.active) this.planner.extend(tile); }
  pointerUp() {
    if (!this.planner.active) return;
    const r = this.planner.finalize();
    if (r.ok) this.ctx.commands.layTrack(r.path, r.cost);
    else if (r.reason) this.ctx.notify(r.reason, 'bad');
  }
  cancel() { if (!this.planner.active) return false; this.planner.reset(); return true; }

  blocked(t) { return !!t && t.owned && !!this.planner.blockReason(t); }
  isOpenGround(t) { const r = this.planner.restrict; this.planner.restrict = null; const ok = !this.planner.blockReason(t); this.planner.restrict = r; return ok; }
  cursor() { const h = this.ctx.view.hover; return this.blocked(h) && !this.planner.active ? 'not-allowed' : 'crosshair'; }

  drawUnder(pen) {
    const p = this.planner, h = this.ctx.view.hover;
    // 깔 수 없는 칸을 미리 빗금으로 표시 (누르기 전에 알 수 있게)
    // 원래 막힌 칸은 빨간 빗금, 튜토리얼에서만 잠근 칸은 살짝 어둡게
    for (const t of this.ctx.game.world.tileList) {
      if (!this.blocked(t)) continue;
      if (p.restricted(t) && !p.restrict.has(t) && this.isOpenGround(t)) pen.poly(pen.diamond(t.i, t.j), 'rgba(46,36,29,.22)', 0);
      else drawBlocked(pen, t);
    }
    for (const t of p.path) if (!t.isHub) pen.poly(pen.diamond(t.i, t.j), 'rgba(214,178,94,.35)', 0);
    if (!p.active && h && h.owned) {
      if (this.blocked(h)) pen.poly(pen.diamond(h.i, h.j), 'rgba(200,96,78,.35)', 3, PALETTE.bad);
      else pen.poly(pen.diamond(h.i, h.j), 'rgba(255,247,224,.25)', 2.5, '#FFF7E0');
    }
  }

  // ✕·점 표시는 나무·바위 그림 위에 그려야 가려지지 않는다
  marks(pen) {
    const p = this.planner, h = this.ctx.view.hover;
    if (p.active) {
      const last = p.path[p.path.length - 1];
      if (p.closed || p.ended) return;
      for (let d = 0; d < 4; d++) {
        const n = this.ctx.game.world.neighbor(last, d);
        if (!n || !n.owned || p.path.includes(n)) continue;
        const [x, y] = iso(n.i + 0.5, n.j + 0.5, 6);
        if (this.blocked(n)) drawCross(pen, x, y);
        else pen.circle(x, y, 4, 'rgba(255,247,224,.9)', 1.4);
      }
    } else if (this.blocked(h)) { const [x, y] = iso(h.i + 0.5, h.j + 0.5, 6); drawCross(pen, x, y, 7); }
  }

  drawOver(pen) {
    const p = this.planner;
    this.marks(pen);
    if (!p.active) return;
    const c = pen.ctx, center = t => iso(t.i + 0.5, t.j + 0.5);
    c.beginPath(); p.path.forEach((t, k) => { const q = center(t); k ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); });
    c.lineWidth = 7; c.strokeStyle = p.closed || p.ended ? 'rgba(110,170,80,.95)' : 'rgba(214,178,94,.95)'; c.stroke();
    for (const t of p.path) { const q = center(t); pen.circle(q[0], q[1], 2.5, PALETTE.ink, 0); }
  }

  tooltip(h) {
    const p = this.planner;
    if (!p.active && h && h.owned && this.blocked(h)) return { title: '선로를 깔 수 없는 칸', lines: [p.blockReason(h), '빗금 친 칸은 피해서 그려 주세요'], tone: 'bad' };
    if (!p.active) return { title: '선로 그리기', lines: ['마을이나 기존 선로에서 드래그를 시작하세요', '기존 선로를 가로지르면 교차로, 맞닿으면 갈림길'] };
    const cost = p.cost(), problem = p.problem();
    return { title: `새 선로 ${p.newLinks().length}칸 · ${cost}G`, lines: [problem || (p.closed ? '고리 완성 · 놓으면 깔기' : p.ended ? '마을에 연결 · 놓으면 깔기' : '놓으면 여기까지 깔기'), '우클릭/Esc: 취소 · 직전 칸으로 되돌리면 지우기'], tone: problem ? 'bad' : 'good' };
  }
}

export class BuildTool extends Tool {
  constructor(ctx) { super(ctx); this.type = null; this.orient = 'i'; }
  get id() { return 'build'; }
  get showsGrid() { return true; }
  setType(type) { this.type = type; }
  get multiTile() { return !!this.type && Array.isArray(BUILDINGS[this.type].footprint); }
  rotate() { if (!this.multiTile) return false; this.orient = this.orient === 'i' ? 'j' : 'i'; return true; }
  evaluation() { const h = this.ctx.view.hover; return this.type && h && h.owned ? this.ctx.game.services.build.evaluate(this.type, h, this.orient) : null; }
  ghost() {
    const ev = this.evaluation();
    if (!ev || !(ev.ok || ev.placeable)) return null;
    return { type: this.type, anchor: ev.tile, axis: ev.axis || 'i', facing: ev.facing ?? null, extent: extentOf(BUILDINGS[this.type], ev.axis || 'i'), throughTrack: ev.tile.hasTrack };
  }
  drawUnder(pen) {
    const ev = this.evaluation();
    if (!ev) return super.drawUnder(pen);
    for (const t of ev.tiles) if (t) pen.poly(pen.diamond(t.i, t.j), ev.ok ? 'rgba(127,190,90,.45)' : 'rgba(200,96,78,.4)', 2.5, ev.ok ? PALETTE.good : PALETTE.red);
  }
  click(tile) {
    if (!this.type || !tile || !tile.owned) return;
    const tut = this.ctx.tutorial;
    if (tut && !tut.allowsBuildAt(tile)) return this.ctx.notify('반짝이는 칸에 지어 주세요', 'warn');
    this.ctx.commands.build(this.type, tile, this.orient);
  }
  tooltip() {
    if (!this.type) return { title: '건설', lines: ['왼쪽 목록에서 지을 건물을 고르세요'] };
    const def = BUILDINGS[this.type], ev = this.evaluation();
    const lines = [def.summary + ` · ${def.cost}G`];
    if (ev && ev.reason) lines.push(ev.reason); else if (ev && ev.warn) lines.push(ev.warn); else lines.push(def.placement);
    if (this.multiTile) lines.push('Q: 방향 돌리기');
    return { title: def.name, lines, tone: !ev ? 'info' : ev.ok ? (ev.warn ? 'warn' : 'good') : 'bad' };
  }
}

export class TrainTool extends Tool {
  constructor(ctx) { super(ctx); this.type = 'raw'; }
  get id() { return 'train'; }
  setType(type) { this.type = type; }
  routeAt(t) { return t && t.route && t.route.connected ? t.route : null; }
  highlightRoute() { return this.routeAt(this.ctx.view.hover); }
  click(tile) {
    const r = this.routeAt(tile);
    if (!r) return this.ctx.notify('마을이나 저장소와 이어진 선로를 클릭하세요', 'bad');
    this.ctx.commands.addTrain(r, this.type);
  }
  tooltip(t) {
    const r = this.routeAt(t), svc = this.ctx.game.services.train, def = TRAIN_TYPES[this.type];
    if (!r) return { title: def.name, lines: ['열차를 넣을 선로를 클릭하세요', `${def.summary} · ${formatGold(svc.cost(this.type))}G`] };
    const reason = svc.check(r, this.type);
    return { title: `${r.kindLabel} 노선 · 열차 ${r.trains.length}/${r.maxTrains}`, lines: [reason || `클릭: ${def.name} 추가 (${formatGold(svc.cost(this.type))}G)`], tone: reason ? 'bad' : 'good' };
  }
}

// 철거: 건물 클릭 = 건물만 철거 / 선로 누르고 끌기 = 선로를 따라 시작 칸~커서에 가장 가까운 칸까지 한 번에 철거
export class DemolishTool extends Tool {
  constructor(ctx) { super(ctx); this.start = null; this.span = []; this.dragged = false; }
  get id() { return 'demolish'; }
  get network() { return this.ctx.game.network; }
  deactivate() { this.reset(); }
  reset() { this.start = null; this.span = []; this.dragged = false; }

  pointerDown(tile) {
    if (!tile || !tile.owned) return false;
    if (tile.hasTrack) { this.start = tile; this.span = [tile]; this.dragged = false; return true; }
    if (tile.building) return true;
    return false;
  }
  pointerMove(tile, plane) {
    if (!this.start) return;
    const end = this.network.nearestReachable(this.start, plane);
    if (end !== this.start) this.dragged = true;
    this.span = this.network.pathAlongTrack(this.start, end) || [this.start];
  }
  pointerUp(tile) {
    if (this.start) {
      const onlyBuilding = !this.dragged && this.start.building && this.start.building.removable;
      if (onlyBuilding) this.ctx.commands.demolish(this.start.building);
      else this.ctx.commands.removeTrack(this.span);
    } else if (tile && tile.building) {
      this.ctx.commands.demolish(tile.building);
    }
    this.reset();
  }
  cancel() { if (!this.start) return false; this.reset(); return true; }

  drawUnder(pen) {
    if (this.span.length) { for (const t of this.span) pen.poly(pen.diamond(t.i, t.j), 'rgba(200,96,78,.55)', 2, PALETTE.red); return; }
    const h = this.ctx.view.hover;
    if (h && h.owned && (h.hasTrack || (h.building && h.building.removable))) pen.poly(pen.diamond(h.i, h.j), 'rgba(200,96,78,.4)', 2.5, PALETTE.red);
    else super.drawUnder(pen);
  }

  tooltip(t) {
    if (this.span.length > 1 || (this.start && this.dragged)) return { title: `선로 ${this.span.length}칸 철거`, lines: ['놓으면 빨간 구간을 걷어내요 (전액 환불)', '우클릭/Esc: 취소'], tone: 'bad' };
    if (!t || !t.owned) return { title: '철거', lines: ['건물을 클릭하거나, 선로를 누른 채 끌어 구간을 고르세요'] };
    if (t.building && t.building.removable) return { title: `${t.building.name} 철거`, lines: [`클릭: 건물만 철거 (+${t.building.refund}G)`, t.hasTrack ? '끌기: 선로 구간 철거' : ''].filter(Boolean), tone: 'bad' };
    if (t.hasTrack) return { title: '선로 철거', lines: ['클릭: 이 칸만 · 끌기: 선로를 따라 여러 칸'], tone: 'bad' };
    return { title: '철거', lines: ['건물을 클릭하거나, 선로를 누른 채 끌어 구간을 고르세요'] };
  }
}
