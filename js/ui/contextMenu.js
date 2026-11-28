// 칸을 누르면 그 자리에 뜨는 선택 메뉴.
//  · 선로 칸   → [열차 넣기] [건설] [노선 정보]   (건설: 그 칸에 지을 수 있는 가공·제작 건물)
//  · 자원 칸   → 그 자원의 생산 건물
//  · 빈 땅     → 저장소 (고르면 놓을 자리·방향을 정하는 모드, R: 회전)
//  · 막힌 땅   → 지형 정리 (기술 「측량 공사」)
// 메뉴는 보여주기와 고르기만 한다. 실제 건설·열차 추가는 Commands가 한다 (SRP).
import { $, Patch, delegate, icon } from './dom.js';
import { BUILDINGS, BUILD_MENU, TRAIN_TYPES, TRAIN_MENU, CARGO_TIERS, RESOURCES, GROUNDS, THEMES, ROLES, roleOf } from '../core/config.js';
import { formatGold, escapeHtml } from '../core/util.js';
import { buildCostOf } from '../core/skills.js';
import { recipeHtml, BuildTooltip } from './buildInfo.js';

export class ContextMenu {
  constructor(root, { game, commands, view, thumbnails, themeIcons, tutorial, sound, notify, onDepot }) {
    Object.assign(this, { root, game, commands, view, thumbnails, themeIcons, tutorial, sound, notify, onDepot });
    this.tile = null; this.page = 'main'; this.patch = new Patch(root);
    this.tip = new BuildTooltip({ game, themeIcons });
    root.addEventListener('pointermove', e => this.tip.move(e));
    root.addEventListener('pointerleave', () => this.tip.hide());
    root.addEventListener('wheel', e => e.stopPropagation(), { passive: true });
    // 흐린(못 고르는) 항목을 누르면 이유만 알려 준다
    root.addEventListener('pointerdown', e => {
      const off = e.target.closest && e.target.closest('.cm-item.off');
      if (!off) return;
      e.stopPropagation(); e.preventDefault();
      const why = off.querySelector('em'); this.notify(why ? why.textContent : '지금은 고를 수 없어요', 'warn');
    }, true);
    delegate(root, {
      close: () => this.close(),
      page: d => { if (this.tutorial && this.tutorial.active && !this.tutorial.allowsUi(`menu:${d.page}`)) return; if (this.game.cycle.isDay) return; this.page = d.page; this.sound.play('pick'); this.render(); this.events('menu:page', d.page); },
      back: () => { this.page = 'main'; this.render(); },
      build: d => this.build(d.type),
      train: d => this.addTrain(d.type),
      route: () => { const r = this.route(); this.close(); if (r) this.view.select({ kind: 'route', ref: r }); },
      depot: () => { const t = this.tile; this.close(); this.onDepot(t); },
      clear: () => { const t = this.tile; this.close(); this.commands.clearTerrain(t); },
    });
  }
  events(name, p) { this.game.events.emit(name, p); }

  get open() { return !this.root.hidden; }
  openAt(tile, pt) {
    this.tile = tile; this.page = this.firstPage(tile);
    if (!this.page) return this.close();
    this.root.hidden = false; this.view.menuTile = tile;
    this.render();
    // 누른 자리 옆에 두고 화면 밖으로 나가지 않게
    const w = this.root.offsetWidth, h = this.root.offsetHeight;
    let x = pt.x + 14, y = pt.y - 20;
    if (x + w > innerWidth - 10) x = pt.x - 14 - w;
    y = Math.max(10, Math.min(y, innerHeight - h - 10));
    this.root.style.left = `${Math.max(10, x)}px`; this.root.style.top = `${y}px`;
    this.root.classList.remove('pop'); void this.root.offsetWidth; this.root.classList.add('pop');
    this.events('menu:opened', tile);
  }
  close() { if (!this.root.hidden) { this.root.hidden = true; this.tip.hide(); this.view.menuTile = null; } }

  route() { const t = this.tile; return t && t.route && t.route.connected ? t.route : null; }
  // 칸 종류에 따라 처음 보이는 페이지
  firstPage(t) {
    if (!t || !t.owned || t.building) return null;
    if (t.hasTrack) return 'main';
    if (t.resource) return 'produce';
    if (t.isLand) return 'land';
    if (GROUNDS[t.ground].clearCost) return 'obstacle';
    return null;
  }

  // ── 고르기 ──
  build(type) {
    const tut = this.tutorial;
    if (tut && (!tut.allowsBuild(type) || !tut.allowsBuildAt(this.tile))) { this.notify('반짝이는 칸에서 안내된 건물을 골라 주세요', 'warn'); return; }
    const t = this.tile; this.close();
    this.commands.build(type, t);
  }
  addTrain(type) {
    const tut = this.tutorial, r = this.route();
    if (tut && !tut.allowsTrain(type)) { this.notify('안내된 열차를 골라 주세요', 'warn'); return; }
    this.close();
    if (r) this.commands.addTrain(r, type);
  }

  // ── 그리기 ──
  head(title, sub) {
    return `<header class="cm-head"><div><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</div><button class="icon-btn" data-action="close" title="닫기 (Esc)">${icon('close')}</button></header>`;
  }
  back() { return `<button class="cm-back" data-action="back">← 뒤로</button>`; }
  item({ action, data = '', ui = '', ico = '', title, sub = '', right = '', disabled = false, reason = '', tipType = '' }) {
    // 낮에는 짓기·사기 항목을 잠근다 (노선 정보 보기는 됨)
    if (this.game.cycle.isDay && action !== 'route' && action !== 'back' && action !== 'close') { disabled = true; reason = '낮에는 짓기·사기를 할 수 없어요 — 밤에 해요'; }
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
      html = this.head(r ? `${r.kindLabel} 노선` : '선로', r ? `열차 ${r.trains.length}/${r.maxTrains}대 · ${escapeHtml(r.hub.name)}` : '마을·저장소와 이어지지 않은 선로')
        + this.item({ action: 'page', data: 'data-page="train"', ui: 'menu:train', ico: icon('train'), title: '열차 넣기', sub: '이 노선에 열차를 추가해요', right: '›', disabled: !r, reason: r ? '' : '마을이나 저장소와 이어야 열차가 다녀요' })
        + this.item({ action: 'page', data: 'data-page="build"', ui: 'menu:build', ico: icon('build'), title: '건설', sub: '이 선로 칸 위에 가공·제작 건물', right: '›' })
        + (r ? this.item({ action: 'route', ui: 'menu:route', ico: icon('routes'), title: '노선 정보', sub: '방향·화물 설정, 열차 회수' }) : '');
    } else if (this.page === 'train') {
      const r = this.route(), svc = g.services.train;
      html = this.head('열차 넣기', `보유 ${svc.owned}/${svc.fleetLimit}대 · 이 노선 ${r ? r.trains.length : 0}/${r ? r.maxTrains : 0}대`) + this.back()
        + TRAIN_MENU.map(type => {
          const d = TRAIN_TYPES[type], cost = svc.cost(type), reason = r ? svc.check(r, type) : '노선이 없어요';
          const tiers = d.tiers.map(x => CARGO_TIERS[x]).join('·');
          return this.item({ action: 'train', data: `data-type="${type}"`, ui: `train:${type}`, ico: `<i class="cm-loco" style="--body:${d.body};--trim:${d.trim}"></i>`,
            title: d.name, sub: `${tiers} 화물 · ${d.summary}`, right: `${formatGold(cost)}G`, disabled: !!reason, reason: reason || '' });
        }).join('');
    } else if (this.page === 'build') {
      const svc = g.services.build;
      const types = BUILD_MENU.filter(type => BUILDINGS[type].kind === 'processor' && svc.available(type))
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
    } else if (this.page === 'obstacle') {
      const ts = g.terrainService, reason = ts.check(t), gr = GROUNDS[t.ground];
      html = this.head(gr.name, '열차도 건물도 지나갈 수 없는 땅')
        + this.item({ action: 'clear', ui: 'menu:clear', ico: icon('build'), title: `지형 정리 · ${gr.clearVerb}`, sub: '평지로 만들어 선로·건물을 놓을 수 있게', right: `${formatGold(ts.cost(t))}G`, disabled: !!reason, reason: reason || '' });
    }
    this.patch.set(html);
  }
}
