// 왼쪽 UI 두 기둥.
//  Sidebar: 큰 카테고리(도구) 버튼 · 골드 · 속도. 언제나 보임.
//  Flyout : 사이드바 왼쪽 빈 공간에 열리는 보조 탭. 건설 목록 / 선택 정보 / 노선 목록을 스크롤 없이 한눈에.
import { $, Patch, delegate, icon } from './dom.js';
import { BUILDINGS, BUILD_MENU, CARGO } from '../core/config.js';
import { formatGold } from '../core/util.js';

const TOOL_BUTTONS = [
  { id: 'select', label: '선택', hint: '정보 보기', key: '1' },
  { id: 'track', label: '선로', hint: '드래그로 깔기', key: '2' },
  { id: 'build', label: '건설', hint: '시설 짓기', key: '3', flyout: true },
  { id: 'train', label: '열차', hint: '노선에 넣기', key: '4' },
  { id: 'demolish', label: '철거', hint: '끌어서 철거', key: '5' },
];

export class Sidebar {
  constructor(root, { game, view, sound, onTool, onUndo, onHelp, onRoutes, onSpeed }) {
    Object.assign(this, { game, view, sound });
    root.innerHTML = `
      <header class="side-head"><div class="brand">순환선<small>1927 철도 경영</small></div>
        <div class="head-btns"><button class="icon-btn" data-action="sound" id="sb-sound" title="소리 켜기/끄기"></button>
        <button class="icon-btn" data-action="help" title="도움말 (H)">${icon('help')}</button></div></header>
      <section class="money" id="sb-money"><span>보유 골드</span><b id="sb-gold">0</b>
        <div class="sub"><span>분당 <em id="sb-income">0</em>G</span><span>열차 <em id="sb-trains">0</em>대</span></div></section>
      <div class="seg speed" id="sb-speed">
        <button data-action="speed" data-v="0" title="일시정지 (Space)">${icon('pause')}</button>
        <button data-action="speed" data-v="1">1×</button><button data-action="speed" data-v="3">3×</button><button data-action="speed" data-v="8">8×</button>
      </div>
      <nav class="tools">${TOOL_BUTTONS.map(t => `<button class="tool" data-action="tool" data-id="${t.id}" data-ui="tool:${t.id}">${icon(t.id)}<span class="t"><b>${t.label}</b><small>${t.hint}</small></span>${t.flyout ? '<i class="chev">◀</i>' : `<kbd>${t.key}</kbd>`}</button>`).join('')}
        <div class="tool-sep"></div>
        <button class="tool" data-action="routes" id="sb-routes" data-ui="routes">${icon('routes')}<span class="t"><b>노선 목록</b><small>수익 한눈에</small></span><i class="chev">◀</i></button>
        <button class="tool undo" data-action="undo" id="sb-undo">${icon('undo')}<span class="t"><b>되돌리기</b><small>마지막 작업</small></span><kbd>Ctrl Z</kbd></button></nav>`;
    this.root = root;
    this.goldEl = $('#sb-gold', root); this.moneyEl = $('#sb-money', root); this.incomeEl = $('#sb-income', root); this.trainsEl = $('#sb-trains', root);
    this.speed = $('#sb-speed', root); this.undoBtn = $('#sb-undo', root); this.routesBtn = $('#sb-routes', root); this.soundBtn = $('#sb-sound', root);
    this.shown = game.wallet.gold;
    delegate(root, {
      tool: d => onTool(d.id), undo: () => onUndo(), help: () => onHelp(), routes: () => onRoutes(),
      speed: d => onSpeed(+d.v),
      sound: () => { sound.toggle(); this.renderSound(); sound.play('click'); },
    });
    this.renderSpeed(); this.renderSound();
  }

  renderSound() { this.soundBtn.innerHTML = icon(this.sound.muted ? 'mute' : 'sound'); this.soundBtn.classList.toggle('off', this.sound.muted); }

  renderSpeed() {
    const c = this.game.clock;
    for (const b of this.speed.children) { const v = +b.dataset.v; b.classList.toggle('on', v === 0 ? c.paused : !c.paused && c.speed === v); }
  }

  // 돈이 늘면 숫자가 굴러 올라가고 살짝 튄다
  bump(tone = 'up') {
    this.moneyEl.classList.remove('bump', 'down'); void this.moneyEl.offsetWidth;
    this.moneyEl.classList.add(tone === 'down' ? 'down' : 'bump');
  }

  update(dt, { routesOpen, locked }) {
    const g = this.game, target = g.wallet.gold;
    const diff = target - this.shown;
    this.shown = Math.abs(diff) < 0.5 ? target : this.shown + diff * Math.min(1, dt * 9);
    this.goldEl.textContent = formatGold(Math.round(this.shown));
    this.incomeEl.textContent = formatGold(g.income.perMinute());
    this.trainsEl.textContent = g.routes.trainCount();
    for (const b of this.root.querySelectorAll('[data-action="tool"]')) {
      b.classList.toggle('on', b.dataset.id === this.view.tool.id);
      b.classList.toggle('locked', !!locked && !locked.tool(b.dataset.id));
    }
    this.routesBtn.classList.toggle('on', routesOpen);
    this.routesBtn.classList.toggle('locked', !!locked && !locked.routes);
    this.undoBtn.disabled = !g.undo.canUndo || (locked && !locked.undo);
  }
}

export class Flyout {
  constructor(root, { game, view, tools, thumbnails = {}, onPick, onClose }) {
    Object.assign(this, { game, view, tools, thumbnails });
    root.innerHTML = `<header class="fly-head"><h4 id="fly-title"></h4><button class="icon-btn" data-action="close" title="닫기 (Esc)">${icon('close')}</button></header><div class="fly-body" id="fly-body"></div>`;
    this.root = root; this.title = $('#fly-title', root); this.body = $('#fly-body', root);
    this.mode = null; this.patch = new Patch(this.body);
    delegate(root, { close: () => onClose(this.mode), pick: d => onPick(d.type) });
  }

  attach({ inspector, routeList }) { this.inspector = inspector; this.routeList = routeList; }

  recipe(def) {
    const chip = k => `<i class="sw" style="background:${CARGO[k].color}"></i>${CARGO[k].name}`;
    if (def.kind === 'producer') return `→ ${chip(def.output)}`;
    return Object.entries(def.inputs).map(([k, n]) => `${chip(k)}×${n}`).join(' + ') + ` → ${chip(def.output)}`;
  }

  paletteHtml(locked) {
    const gold = this.game.wallet.gold, sel = this.tools.build.type;
    return BUILD_MENU.map(type => {
      const d = BUILDINGS[type], lock = locked && !locked.build(type);
      return `<button class="card-btn kind-${d.kind} ${sel === type ? 'on' : ''} ${gold < d.cost ? 'poor' : ''} ${lock ? 'locked' : ''}" data-action="pick" data-type="${type}" data-ui="build:${type}">
        <span class="pic" style="${this.thumbnails[type] ? `background-image:url(${this.thumbnails[type]})` : ''}"></span><b>${d.name}</b><span class="cost">${d.cost}G</span><span class="recipe">${this.recipe(d)}</span><small>${d.placement}</small></button>`;
    }).join('');
  }

  modeFor(routesOpen) {
    if (this.view.tool.id === 'build') return 'build';
    if (this.view.selection && this.inspector.content()) return 'inspect';
    return routesOpen ? 'routes' : null;
  }

  render({ routesOpen, locked }) {
    const mode = this.modeFor(routesOpen);
    if (mode !== this.mode) {
      this.mode = mode; this.patch = new Patch(this.body); this.body.innerHTML = '';
      this.root.classList.toggle('open', !!mode);
      this.root.classList.remove('swap'); void this.root.offsetWidth; if (mode) this.root.classList.add('swap');
    }
    if (mode === 'build') { this.title.textContent = '건설할 건물'; this.patch.set(`<p class="fly-hint">고른 뒤 지도에서 칸을 클릭하세요</p><div class="palette">${this.paletteHtml(locked)}</div>`); }
    else if (mode === 'inspect') { this.title.textContent = this.view.selection.kind === 'route' ? '노선 정보' : '건물 정보'; this.patch.set(this.inspector.content()); }
    else if (mode === 'routes') { this.title.textContent = '노선 목록'; this.patch.set(this.routeList.html()); }
  }
}
