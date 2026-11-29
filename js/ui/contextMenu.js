// 칸을 누르면 그 자리에 뜨는 선택 메뉴. 머리를 잡고 끌어 옮길 수 있고, 화면 밖으로 나가지 않는다.
//  · 선로 칸   → [열차] [방향] [건설] [노선 정보]
//               열차: 열차마다 화물칸 −/+ · [운행 설정] 정거장마다 할 일(싣기·내리기·팔기·넣기·꺼내기·건너뛰기) + 마을·저장소는 화물 고르기
//  · 자원 칸   → 그 자원의 생산 건물
//  · 빈 땅     → 저장소 (고르면 놓을 자리·방향을 정하는 모드, R: 회전)
//  · 막힌 땅   → 메뉴 없음 (지형 통과 연구로 그 위에 선로만)
// 메뉴는 보여주기와 고르기만 한다. 실제 건설·열차 추가·설정 변경은 Commands가 한다 (SRP).
import { $, Patch, delegate, icon, draggable, place } from './dom.js';
import { BUILDINGS, BUILD_MENU, RULES, CARGO, STOP_MODES, STOP_FILTER, STOP_KIND_LABEL, RESOURCES, GROUNDS, THEMES, ROLES, roleOf } from '../core/config.js';
import { formatGold, escapeHtml } from '../core/util.js';
import { buildCostOf, MODS } from '../core/skills.js';
import { recipeHtml, BuildTooltip } from './buildInfo.js';

export class ContextMenu {
  constructor(root, { game, commands, view, thumbnails, themeIcons, tutorial, sound, notify, onDepot, onFocus }) {
    Object.assign(this, { root, game, commands, view, thumbnails, themeIcons, tutorial, sound, notify, onDepot, onFocus });
    this.tile = null; this.page = 'main'; this.trainIdx = 0; this.patch = new Patch(root);
    this.tip = new BuildTooltip({ game, themeIcons });
    draggable(root, '.cm-head');
    root.addEventListener('pointermove', e => this.tip.move(e));
    root.addEventListener('pointerleave', () => this.tip.hide());
    this.wireTrack();
    root.addEventListener('pointerover', e => { const row = e.target.closest && e.target.closest('[data-stop]'); this.view.menuStop = row ? this.stopOf(row.dataset.stop) : null; });
    root.addEventListener('pointerleave', () => { this.view.menuStop = null; });
    root.addEventListener('wheel', e => e.stopPropagation(), { passive: true });
    // 흐린(못 고르는) 항목을 누르면 이유만 알려 준다
    root.addEventListener('pointerdown', e => {
      const off = e.target.closest && e.target.closest('.cm-item.off, .cm-mini.off');
      if (!off) return;
      e.stopPropagation(); e.preventDefault();
      const why = off.dataset.reason || (off.querySelector('em') && off.querySelector('em').textContent);
      this.notify(why || '지금은 고를 수 없어요', 'warn');
    }, true);
    delegate(root, {
      close: () => this.close(),
      page: d => this.go(d.page),
      back: () => this.go(this.page === 'orders' ? 'train' : 'main'),
      build: d => this.build(d.type),
      wagonAdd: d => this.addWagon(d.idx),
      wagonOut: d => this.removeWagon(d.idx),
      orders: d => { this.trainIdx = +d.idx; this.trackX = 0; this.go('orders'); },
      stopMode: d => this.setStop(d.key, r => ({ ...r, m: d.mode })),
      stopToggle: d => { const b = this.stopOf(d.key); if (!b) return; const opts = Object.keys(STOP_MODES[b.kind] || {}), off = opts.find(m => m === 'skip' || m === 'pass');
        this.setStop(d.key, r => ({ ...r, m: r.m === off ? opts[0] : off })); },
      stopCargo: d => this.setStop(d.key, r => {
        if (d.cargo === '*') return { ...r, c: null };
        const set = new Set(r.c || []); set.has(d.cargo) ? set.delete(d.cargo) : set.add(d.cargo);
        return { ...r, c: [...set] };
      }),
      ordersAll: () => { const r = this.route(), t = this.train(); if (r && t) { this.commands.copyOrders(r, t); this.render(); } },
      ordersReset: () => { const r = this.route(), t = this.train(); if (r && t) { this.commands.resetOrders(r, t); this.render(); } },
      flip: () => { const r = this.route(); if (r) { this.commands.flip(r); this.render(); } },
      route: () => { const r = this.route(); this.close(); if (r) this.view.select({ kind: 'route', ref: r }); },
      depot: () => { const t = this.tile; this.close(); this.onDepot(t); },
      port: () => { const t = this.tile; this.close(); this.onDepot(t, 'port'); },
      terminal: () => { const t = this.tile; this.close(); this.onDepot(t, 'terminal'); },
      facility: d => { const t = this.tile; this.close(); this.onDepot(t, d.type); },
    });
  }
  events(name, p) { this.game.events.emit(name, p); }
  go(page) {
    if (this.tutorial && this.tutorial.active && page !== 'main' && page !== 'orders' && !this.tutorial.allowsUi(`menu:${page}`)) return;
    this.page = page; this.sound.play('pick'); this.render(); this.events('menu:page', page);
  }

  get open() { return !this.root.hidden; }
  openAt(tile, pt) {
    this.tile = tile; this.page = this.firstPage(tile); this.trainIdx = 0; this.stopSel = null; this.trackX = 0;
    if (!this.page) return this.close();
    this.root.hidden = false; this.view.menuTile = tile;
    this.render();
    // 누른 자리 옆에 두고 화면 밖으로 나가지 않게 (커지면 dom.draggable이 다시 맞춘다)
    const w = this.root.offsetWidth;
    let x = pt.x + 14;
    if (x + w > innerWidth - 10) x = pt.x - 14 - w;
    place(this.root, x, pt.y - 20);
    this.root.classList.remove('pop'); void this.root.offsetWidth; this.root.classList.add('pop');
    this.events('menu:opened', tile);
  }
  // 노선 정보 창에서 [열차 · 운행 설정]: 그 노선 선로 칸 하나를 골라 열차 페이지로 연다
  openRoute(r) {
    const tile = [...r.tiles].find(t => !t.isHub && !t.building) || [...r.tiles][0];
    if (!tile) return;
    this.openAt(tile, { x: innerWidth - 360 - 380, y: 70 });
    this.go('train');
  }
  close() { if (!this.root.hidden) { this.root.hidden = true; this.tip.hide(); this.view.menuTile = null; this.view.menuRoute = null; this.view.menuStop = null; } }

  route() { const t = this.tile; return t && t.route && t.route.connected ? t.route : null; }
  train() { const r = this.route(); return r ? r.trains[Math.min(this.trainIdx, r.trains.length - 1)] || null : null; }
  // 칸 종류에 따라 처음 보이는 페이지
  firstPage(t) {
    if (!t || !t.owned || t.building) return null;
    if (t.hasTrack) return 'main';
    if (t.resource) return 'produce';
    if (t.isLand) return 'land';
    return null; // 막힌 땅: 지형 통과 연구로 선로만
  }

  // ── 고르기 ──
  build(type) {
    const tut = this.tutorial;
    if (tut && (!tut.allowsBuild(type) || !tut.allowsBuildAt(this.tile))) { this.notify('반짝이는 칸에서 안내된 건물을 골라 주세요', 'warn'); return; }
    const t = this.tile; this.close();
    this.commands.build(type, t);
  }
  // 열차 = 화물칸 묶음. idx 없으면 새 열차(화물칸 1칸, 기관차 자동)
  trainAt(idx) { const r = this.route(); return r && idx !== undefined && idx !== '' ? r.trains[+idx] || null : null; }
  addWagon(idx) {
    const r = this.route(), tut = this.tutorial;
    if (!r) return;
    const train = this.trainAt(idx);
    if (tut && tut.active && !tut.allowsUi(train ? 'wagon:add' : 'train:new')) { this.notify('안내된 버튼을 눌러 주세요', 'warn'); return; }
    if (train) this.commands.addWagon(r, train); else this.commands.addTrain(r);
    this.render();
  }
  removeWagon(idx) {
    const r = this.route(), train = this.trainAt(idx);
    if (!r || !train || (this.tutorial && this.tutorial.active)) return;
    this.commands.removeWagon(r, train); this.render();
  }
  stopOf(key) { const r = this.route(); return r ? r.stops(this.game.world).find(b => b.key === key) : null; }
  setStop(key, fn) {
    const r = this.route(), t = this.train(), b = this.stopOf(key); if (!r || !t || !b) return;
    this.commands.setOrder(r, t, b, fn(t.orders.rule(b))); this.sound.play('pick'); this.render();
  }
  // 이 노선에서 다룰 수 있는 화물: 생산·가공 결과물 + 저장소에 든 것 + 열차에 실린 것
  routeCargo(r) {
    const set = new Set();
    for (const b of r.stops(this.game.world)) {
      if (b.kind === 'producer') set.add(b.output);
      if (b.kind === 'processor') { set.add(b.product); for (const k in b.inputs) set.add(k); }
      if (b.kind === 'depot') for (const k of Object.keys(b.stock)) set.add(k);
    }
    for (const t of r.trains) for (const [k] of t.entries()) set.add(k);
    return [...set].filter(k => CARGO[k]);
  }
  // v7.3 운행 설정 = 가로 노선도. 창 크기는 그대로, 노선도 안에서 좌우로 끌어 넘긴다.
  // 동그라미를 누르면 그 정거장을 고르고(아래에서 설정) 지도가 그쪽으로 이동한다.
  wireTrack() {
    let st = null;
    this.root.addEventListener('pointerdown', e => {
      const tr = e.target.closest && e.target.closest('.oh-track');
      if (!tr || e.button !== 0) return;
      st = { x: e.clientX, left: tr.scrollLeft, tr, moved: false, id: e.pointerId };
      tr.setPointerCapture(e.pointerId);
    });
    this.root.addEventListener('pointermove', e => {
      if (!st) return;
      const dx = e.clientX - st.x;
      if (Math.abs(dx) > 4) { st.moved = true; st.tr.classList.add('drag'); }
      if (st.moved) { st.tr.scrollLeft = st.left - dx; this.trackX = st.tr.scrollLeft; this.trackBar(st.tr); }
    });
    const end = e => {
      if (!st) return;
      const { moved, tr } = st; st = null; tr.classList.remove('drag');
      if (moved) return;
      const hit = document.elementFromPoint(e.clientX, e.clientY), stop = hit && hit.closest && hit.closest('[data-stopsel]');
      if (stop) this.pickStop(stop.dataset.stopsel);
    };
    this.root.addEventListener('pointerup', end); this.root.addEventListener('pointercancel', () => { if (st) { st.tr.classList.remove('drag'); st = null; } });
    // 휠도 좌우로
    this.root.addEventListener('wheel', e => { const tr = e.target.closest && e.target.closest('.oh-track'); if (!tr) return; tr.scrollLeft += e.deltaY + e.deltaX; this.trackX = tr.scrollLeft; this.trackBar(tr); }, { passive: true });
  }
  // 노선도 아래 얇은 위치 막대 (지금 보이는 구간)
  trackBar(tr) {
    const bar = this.root.querySelector('.oh-bar i'); if (!bar) return;
    const w = tr.clientWidth / tr.scrollWidth;
    bar.style.width = `${Math.min(100, w * 100)}%`; bar.style.left = `${tr.scrollLeft / tr.scrollWidth * 100}%`;
    bar.parentElement.hidden = w >= 0.999;
  }
  pickStop(key) {
    const b = this.stopOf(key); if (!b) return;
    this.stopSel = key; this.sound.play('pick');
    if (this.onFocus) this.onFocus(...b.center);
    this.view.menuStop = b;
    this.render();
  }
  stopLabel(o, b) {
    if (o.skips(b)) return '통과';
    const r = o.rule(b), m = (STOP_MODES[b.kind] || {})[r.m] || '';
    return r.c ? `${m} · ${r.c.map(k => CARGO[k] ? CARGO[k].name : k).join('·')}` : m;
  }
  orderTrack(r, train) {
    const o = train.orders, stops = [...new Set(r.stops(this.game.world))];
    if (!stops.some(b => b.key === this.stopSel)) this.stopSel = stops[0] ? stops[0].key : null;
    const cols = stops.map((b, n) => `<div class="oh-stop k-${b.kind} ${o.skips(b) ? 'off' : ''} ${b.key === this.stopSel ? 'sel' : ''}" data-stopsel="${b.key}" data-stop="${b.key}" title="누르면 고르고 지도에서 보기">
        <i class="oh-dot">${n + 1}</i><b>${escapeHtml(b.name)}</b><small>${escapeHtml(this.stopLabel(o, b))}</small></div>`).join('');
    const end = `<div class="oh-stop oh-end"><i class="oh-dot">${icon(r.isLoop ? 'routes' : 'undo')}</i><b>${r.isLoop ? '1번으로' : '되돌아감'}</b><small>${r.isLoop ? '다시 돌아요' : '끝에서 반대로'}</small></div>`;
    return `<div class="oh-track"><div class="oh-line">${cols}${end}</div></div><div class="oh-bar" hidden><i></i></div>`;
  }
  // 고른 정거장 설정: 들름/통과 · 할 일 · (마을·저장소) 화물
  orderDetail(r, train) {
    const b = this.stopOf(this.stopSel); if (!b) return '';
    const o = train.orders, rule = o.rule(b), opts = STOP_MODES[b.kind] || {}, off = o.skips(b);
    const acts = Object.entries(opts).filter(([m]) => m !== 'skip' && m !== 'pass');
    const visit = `<div class="od-seg">${this.mini({ action: 'stopToggle', data: `data-key="${b.key}"`, label: '들름', cls: off ? '' : 'on' })}${this.mini({ action: 'stopToggle', data: `data-key="${b.key}"`, label: '통과', cls: off ? 'on' : '' })}</div>`;
    const modes = !off && acts.length > 1 ? `<div class="od-seg">${acts.map(([m, label]) => this.mini({ action: 'stopMode', data: `data-key="${b.key}" data-mode="${m}"`, label, cls: rule.m === m ? 'on' : '' })).join('')}</div>` : (!off && acts.length ? `<span class="od-act">${acts[0][1]}</span>` : '');
    const all = this.routeCargo(r);
    const chips = STOP_FILTER[b.kind] && !off && all.length ? `<div class="od-chips">${this.mini({ action: 'stopCargo', data: `data-key="${b.key}" data-cargo="*"`, label: '모든 화물', cls: rule.c ? '' : 'on' })}${all.map(k => this.mini({ action: 'stopCargo', data: `data-key="${b.key}" data-cargo="${k}"`, label: `<i class="sc-dot" style="background:${CARGO[k].color}"></i>${escapeHtml(CARGO[k].name)}`, cls: rule.c && rule.c.includes(k) ? 'on' : '' })).join('')}</div>` : '';
    const what = b.kind === 'producer' ? CARGO[b.output].name : b.kind === 'processor' ? `${Object.keys(b.inputs).map(k => CARGO[k].name).join('+')} → ${CARGO[b.product].name}` : b.kind === 'depot' ? `${b.total}/${b.capacity()} 보관` : '';
    return `<div class="oh-detail k-${b.kind}"><div class="oh-dhead"><i class="oh-dot sm"></i><b>${escapeHtml(b.name)}</b><small>${STOP_KIND_LABEL[b.kind] || ''}${what ? ' · ' + escapeHtml(what) : ''}</small></div>
      <div class="oh-ctl">${visit}${modes}</div>${chips}</div>`;
  }
  // 이 열차가 싣게 되는 화물 (운행 설정대로 들르는 곳 기준)
  carriedBy(r, train) {
    const o = train.orders, set = new Set();
    for (const b of new Set(r.stops(this.game.world))) {
      if (o.skips(b)) continue;
      const m = o.mode(b);
      if (b.kind === 'producer') set.add(b.output);
      if (b.kind === 'processor' && m !== 'drop') { set.add(b.product); for (const k of Object.keys(b.byproduct || {})) set.add(k); }
      if (b.kind === 'depot' && m === 'take') for (const k of (o.rule(b).c || Object.keys(b.stock))) set.add(k);
    }
    return [...set].filter(k => CARGO[k]);
  }
  // 칸마다 실린 화물 색 (빈 칸은 어둡게)
  strip(t) { return `<span class="tr-strip">${t.carCargo().map(k => `<i style="${k ? `background:${CARGO[k].color}` : ''}" title="${k ? escapeHtml(CARGO[k].name) : '빈 칸'}"></i>`).join('')}</span>`; }
  mini({ action, data = '', ui = '', label, reason = '', cls = '', title = '' }) {
    if (this.tutorial && this.tutorial.active && !reason && (!ui || !this.tutorial.allowsUi(ui))) reason = '지금은 안내된 항목만 고를 수 있어요';
    const tip = reason || title;
    return `<button class="cm-mini ${cls} ${reason ? 'off' : ''}" data-action="${action}" ${data} ${ui ? `data-ui="${ui}"` : ''} ${reason ? `data-reason="${escapeHtml(reason)}"` : ''} ${tip ? `title="${escapeHtml(tip)}"` : ''}>${label}</button>`;
  }

  // ── 그리기 ──
  head(title, sub) {
    return `<header class="cm-head" title="잡고 끌어서 옮기기"><div><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</div><button class="icon-btn" data-action="close" title="닫기 (Esc)">${icon('close')}</button></header>`;
  }
  back(label = '뒤로') { return `<button class="cm-back" data-action="back">‹ ${label}</button>`; }
  item({ action, data = '', ui = '', ico = '', title, sub = '', right = '', disabled = false, reason = '', tipType = '' }) {
    // 튜토리얼 중에는 안내된 항목만 누를 수 있다
    if (this.tutorial && this.tutorial.active && ui && !this.tutorial.allowsUi(ui)) { disabled = true; reason = reason || '지금은 안내된 항목만 고를 수 있어요'; }
    return `<button class="cm-item ${disabled ? 'off' : ''}" data-action="${action}" ${data} ${ui ? `data-ui="${ui}"` : ''} ${tipType ? `data-tip-type="${tipType}" data-tip-reason="${escapeHtml(reason)}"` : ''} ${disabled ? 'aria-disabled="true"' : ''}>
      <span class="cm-ico">${ico}</span><span class="cm-txt"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}${reason && disabled ? `<em>${escapeHtml(reason)}</em>` : ''}</span><span class="cm-right">${right}</span></button>`;
  }
  pic(type) { const u = this.thumbnails[type]; return u ? `<i class="cm-pic" style="background-image:url(${u})"></i>` : ''; }

  render() {
    const t = this.tile, g = this.game;
    if (!t) return;
    let html = '';
    if (this.page === 'main') {
      const r = this.route();
      html = this.head(r ? `${r.kindLabel} 노선` : '선로', r ? `${escapeHtml(r.hub.name)} 출발 · 정거장 ${new Set(r.stops(g.world)).size}곳` : '마을·저장소와 이어지지 않은 선로')
        + this.item({ action: 'page', data: 'data-page="train"', ui: 'menu:train', ico: icon('train'), title: '열차', sub: r ? `${r.trains.length}대 · 화물칸 ${r.wagons}/${r.maxWagons}칸 · 운행 설정` : '', right: '›', disabled: !r, reason: r ? '' : '마을이나 저장소와 이어야 열차가 다녀요' })
        + (r && r.canFlip ? this.item({ action: 'flip', ui: 'menu:flip', ico: icon('undo'), title: '방향 바꾸기', sub: '갈림길·고리에서 반대쪽부터 돌아요' }) : '')
        + this.item({ action: 'page', data: 'data-page="build"', ui: 'menu:build', ico: icon('build'), title: '건설', sub: '이 선로 칸 위에 가공·제작 건물', right: '›' })
        + (r ? this.item({ action: 'route', ui: 'menu:route', ico: icon('routes'), title: '노선 정보', sub: '수익·열차·저장소 현황' }) : '');
    } else if (this.page === 'train') {
      // 열차마다 카드: 칸 띠(실린 화물 색) · 적재 · [−][+] · [운행 설정]. 맨 아래 [새 열차]
      const r = this.route(), svc = g.services.train, cost = formatGold(svc.cost()), per = (r && r.trains[0] ? r.trains[0].perWagon : 8);
      const rows = r ? r.trains.map((tr, i) => `<div class="tr-card">
          <div class="tr-top"><b>열차 ${i + 1}</b><span class="tr-meta">${tr.wagons}칸 · ${tr.load}/${tr.capacity}${tr.stopped ? ' · 정차 중' : ''}</span>
            <span class="cm-btns">${this.mini({ action: 'wagonOut', data: `data-idx="${i}"`, ui: 'wagon:out', label: '−', title: '마지막 칸 빼기 (값 돌려받음)' })}${this.mini({ action: 'wagonAdd', data: `data-idx="${i}"`, ui: 'wagon:add', label: `+ ${cost}G`, reason: svc.checkWagon(r, tr) || '', cls: 'add', title: '화물칸 1칸 붙이기' })}</span></div>
          ${this.strip(tr)}
          <button class="tr-orders" data-action="orders" data-idx="${i}">${icon('routes')}<span>운행 설정</span><small>${tr.orders.changed ? `바꾼 곳 ${tr.orders.changed}` : '기본'}</small><i>›</i></button>
        </div>`).join('') : '';
      html = this.head('열차', r ? `화물칸 노선 ${r.wagons}/${r.maxWagons} · 전체 ${svc.owned}/${svc.limit} · ${r.isLoop ? '순환선' : '왕복선(1대)'}` : '') + this.back()
        + `<div class="cm-scroll">${rows || '<p class="cm-empty">아직 열차가 없어요</p>'}</div>`
        + (r ? this.item({ action: 'wagonAdd', ui: 'train:new', ico: icon('train'), title: '새 열차', sub: r.trains.length ? '화물칸 1칸 · 마지막 열차의 운행 설정을 이어받아요' : '화물칸 1칸으로 시작 · 기관차는 자동', right: `${cost}G`, disabled: !!svc.checkTrain(r), reason: svc.checkTrain(r) || '' }) : '')
        + `<p class="cm-note">화물칸 1칸 = 어떤 화물이든 ${per}개 · 열차당 최대 ${RULES.maxWagons + (MODS.trainLength || 0)}칸</p>`;
    } else if (this.page === 'orders') {
      const r = this.route(), tr = this.train();
      if (!r || !tr) { this.page = 'train'; return this.render(); }
      const i = r.trains.indexOf(tr);
      const tabs = r.trains.length > 1 ? `<div class="tr-tabs">${r.trains.map((x, k) => `<button class="${k === i ? 'on' : ''}" data-action="orders" data-idx="${k}">열차 ${k + 1}${x.orders.changed ? '<i></i>' : ''}</button>`).join('')}</div>` : '';
      const carried = this.carriedBy(r, tr);
      html = this.head(`열차 ${i + 1} 운행 설정`, `${tr.wagons}칸 · ${tr.load}/${tr.capacity} · ${r.isLoop ? '순환선' : '왕복선'}`) + this.back('열차')
        + tabs
        + `<div class="od-sum"><span>싣는 화물</span>${carried.length ? carried.map(k => `<em><i class="sc-dot" style="background:${CARGO[k].color}"></i>${escapeHtml(CARGO[k].name)}</em>`).join('') : '<em class="none">없음 — 들르는 곳을 확인하세요</em>'}</div>`
        + this.orderTrack(r, tr) + this.orderDetail(r, tr)
        + `<div class="sc-foot"><span class="od-hint">노선도는 좌우로 끌어서 · 동그라미를 누르면 지도 이동</span>${r.trains.length > 1 ? this.mini({ action: 'ordersAll', label: '모든 열차에 똑같이', title: '이 열차의 설정을 이 노선의 다른 열차에도 적용' }) : ''}${tr.orders.changed ? this.mini({ action: 'ordersReset', label: '기본값으로' }) : ''}</div>`;
    } else if (this.page === 'build') {
      const svc = g.services.build;
      const era = g.eras ? g.eras.current : 1;
      const types = BUILD_MENU.filter(type => BUILDINGS[type].kind === 'processor' && svc.available(type) && (!BUILDINGS[type].era || era >= BUILDINGS[type].era))
        .map(type => ({ type, ev: svc.evaluate(type, t), role: roleOf(BUILDINGS[type]) }))
        .sort((a, b) => (b.ev.ok - a.ev.ok) || (a.role === b.role ? 0 : a.role === 'process' ? -1 : 1));
      const groups = ['process', 'craft'].map(role => {
        const list = types.filter(x => x.role === role);
        if (!list.length) return '';
        return `<div class="cm-group">${ROLES[role]}</div>` + list.map(({ type, ev }) => {
          const d = BUILDINGS[type], th = d.theme || 'forest', cost = buildCostOf(type);
          const tutBlock = this.tutorial && this.tutorial.active && !this.tutorial.allowsBuild(type) ? '지금은 안내된 건물만 지을 수 있어요' : '';
          const reason = tutBlock || (ev.ok ? '' : ev.reason);
          return this.item({ action: 'build', data: `data-type="${type}"`, ui: `build:${type}`, tipType: type, reason,
            ico: `${this.pic(type)}<img class="cm-theme" src="${this.themeIcons[th] || ''}" alt="">`, title: d.name, sub: recipeHtml(d), right: `${formatGold(cost)}G`, disabled: !!reason });
        }).join('');
      }).join('');
      html = this.head('건설', '선로가 건물을 관통해요 · 마우스를 올리면 설명') + (t.hasTrack && this.route() ? this.back() : '') + `<div class="cm-scroll">${groups || '<p class="cm-empty">지을 수 있는 건물이 없어요</p>'}</div>`;
    } else if (this.page === 'produce') {
      const svc = g.services.build, res = RESOURCES[t.resource];
      const types = BUILD_MENU.filter(type => BUILDINGS[type].kind === 'producer' && BUILDINGS[type].resource === t.resource);
      html = this.head(`${res.name} 자원`, '생산 건물을 지으면 옆 선로의 열차가 실어 가요')
        + (types.length ? types.map(type => {
          const d = BUILDINGS[type], ev = svc.evaluate(type, t), th = d.theme || 'forest';
          const reason = ev.ok ? '' : ev.reason;
          return this.item({ action: 'build', data: `data-type="${type}"`, ui: `build:${type}`, tipType: type, reason,
            ico: `${this.pic(type)}<img class="cm-theme" src="${this.themeIcons[th] || ''}" alt="">`, title: `${d.name} 짓기`, sub: recipeHtml(d) + (ev.ok && ev.warn ? ` · <span class="cm-warn">${escapeHtml(ev.warn)}</span>` : ''), right: `${formatGold(buildCostOf(type))}G`, disabled: !!reason });
        }).join('') : '<p class="cm-empty">이 자원을 쓰는 건물이 아직 없어요</p>');
    } else if (this.page === 'land') {
      const svc = g.services.build, ev = svc.evaluate('depot', t, 'i'), ev2 = svc.evaluate('depot', t, 'j');
      const ok = ev.ok || ev2.ok, reason = ok ? '' : (ev.reason || ev2.reason);
      html = this.head('빈 땅', THEMES[t.territory.type].name)
        + this.item({ action: 'depot', ui: 'build:depot', ico: this.pic('depot'), tipType: 'depot', reason, title: '저장소 짓기', sub: '2칸 · 고른 뒤 R로 방향 돌리고 클릭해서 놓기', right: `${formatGold(buildCostOf('depot'))}G`, disabled: !ok });
      if (g.eras && g.eras.current >= 2) {
        const pa = svc.evaluate('port', t, 'i'), pb = svc.evaluate('port', t, 'j'), pok = pa.ok || pb.ok;
        html += this.item({ action: 'port', ui: 'build:port', ico: this.pic('port'), tipType: 'port', reason: pok ? '' : (pa.reason || pb.reason), title: '항구 짓기', sub: '대륙 사이 배 · 바다(지도 가장자리)나 물가에 닿게', right: `${formatGold(buildCostOf('port'))}G`, disabled: !pok });
      }
      if (g.eras && g.eras.current >= 6) {
        const ta = svc.evaluate('terminal', t, 'i'), tb = svc.evaluate('terminal', t, 'j'), tok = ta.ok || tb.ok;
        html += this.item({ action: 'terminal', ui: 'build:terminal', ico: this.pic('terminal'), tipType: 'terminal', reason: tok ? '' : (ta.reason || tb.reason), title: '컨테이너 터미널 짓기', sub: '용량 300 · 여기서는 싣고 내려도 바로 출발', right: `${formatGold(buildCostOf('terminal'))}G`, disabled: !tok });
      }
      // v7.9 대형 시설 (지금 시대까지 열린 것 · 종류마다 하나)
      const era = g.eras ? g.eras.current : 1;
      const facs = Object.entries(BUILDINGS).filter(([, d]) => d.kind === 'facility' && d.era <= era);
      if (facs.length) html += `<div class="cm-group">대형 시설</div>` + facs.map(([type, d]) => {
        const built = g.registry.all().some(b => b.type === type);
        const a = svc.evaluate(type, t, 'i'), b = svc.evaluate(type, t, 'j'), ok = a.ok || b.ok;
        return this.item({ action: 'facility', data: `data-type="${type}"`, ui: `build:${type}`, ico: icon(d.icon || 'build'), tipType: type, reason: built ? '이미 지었어요 — 정보 창에서 레벨을 올려요' : ok ? '' : (a.reason || b.reason), title: `${d.name} 짓기`, sub: `${d.effect} (레벨마다)`, right: `${formatGold(buildCostOf(type))}G`, disabled: built || !ok });
      }).join('');
    }
    this.view.menuRoute = this.page === 'train' || this.page === 'orders' ? this.route() : null;
    this.root.classList.toggle('cm-wide', this.page === 'orders');
    this.patch.set(html);
    const tr = this.root.querySelector('.oh-track');
    if (tr) {
      tr.scrollLeft = this.trackX || 0;
      const sel = tr.querySelector('.oh-stop.sel');
      if (sel && (sel.offsetLeft < tr.scrollLeft || sel.offsetLeft + sel.offsetWidth > tr.scrollLeft + tr.clientWidth)) tr.scrollLeft = sel.offsetLeft - tr.clientWidth / 2 + sel.offsetWidth / 2;
      this.trackX = tr.scrollLeft; this.trackBar(tr);
    }
  }
}
