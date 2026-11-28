// 왼쪽 UI 두 기둥.
//  Sidebar: 큰 카테고리(도구) 버튼 · 골드 · 속도. 언제나 보임.
//  Flyout : 사이드바 왼쪽 빈 공간에 열리는 보조 탭. 건설 목록 / 선택 정보 / 노선 목록을 스크롤 없이 한눈에.
import { $, Patch, delegate, icon } from './dom.js';
import { BUILDINGS, BUILD_MENU, CARGO, CARGO_TIERS, TRAIN_TYPES, TRAIN_MENU, THEMES, ROLES, roleOf } from '../core/config.js';
import { formatGold, escapeHtml } from '../core/util.js';
import { MODS, buildCostOf } from '../core/skills.js';

const TOOL_BUTTONS = [
  { id: 'select', label: '선택', hint: '정보 보기', key: '1' },
  { id: 'track', label: '선로', hint: '드래그로 깔기', key: '2' },
  { id: 'build', label: '건설', hint: '시설 짓기', key: '3', flyout: true },
  { id: 'train', label: '열차', hint: '종류 골라 넣기', key: '4', flyout: true },
  { id: 'demolish', label: '철거', hint: '끌어서 철거', key: '5' },
];

export class Sidebar {
  constructor(root, { game, view, sound, onTool, onUndo, onHelp, onRoutes, onSkills, onSpeed }) {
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
        <button class="tool" data-action="skills" id="sb-skills" data-ui="skills" title="기술 (K)">${icon('skills')}<span class="t"><b>기술</b><small id="sb-skill-sub">포인트로 영구 강화</small></span><em class="pt-badge" id="sb-points" hidden>0</em></button>
        <button class="tool undo" data-action="undo" id="sb-undo">${icon('undo')}<span class="t"><b>되돌리기</b><small>마지막 작업</small></span><kbd>Ctrl Z</kbd></button></nav>`;
    this.root = root;
    this.goldEl = $('#sb-gold', root); this.moneyEl = $('#sb-money', root); this.incomeEl = $('#sb-income', root); this.trainsEl = $('#sb-trains', root);
    this.speed = $('#sb-speed', root); this.undoBtn = $('#sb-undo', root); this.routesBtn = $('#sb-routes', root); this.soundBtn = $('#sb-sound', root);
    this.skillsBtn = $('#sb-skills', root); this.pointsEl = $('#sb-points', root);
    this.shown = game.wallet.gold;
    delegate(root, {
      tool: d => onTool(d.id), undo: () => onUndo(), help: () => onHelp(), routes: () => onRoutes(), skills: () => onSkills(),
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
    this.trainsEl.textContent = `${g.routes.trainCount()}/${g.services.train.fleetLimit}`;
    for (const b of this.root.querySelectorAll('[data-action="tool"]')) {
      b.classList.toggle('on', b.dataset.id === this.view.tool.id);
      b.classList.toggle('locked', !!locked && !locked.tool(b.dataset.id));
    }
    this.routesBtn.classList.toggle('on', routesOpen);
    this.routesBtn.classList.toggle('locked', !!locked && !locked.routes);
    this.undoBtn.disabled = !g.undo.canUndo || (locked && !locked.undo);
    const pts = g.skills.points;
    this.pointsEl.hidden = pts <= 0; this.pointsEl.textContent = pts;
    this.skillsBtn.classList.toggle('ready', g.skills.anyLearnable());
    this.skillsBtn.classList.toggle('locked', !!locked);
  }
}

// 건설 카드에 마우스를 올리면 커서 옆에 뜨는 설명 (테마·역할·가격·레시피·짓는 곳·선호 마을)
class BuildTooltip {
  constructor(flyout, themeIcons) {
    this.flyout = flyout; this.themeIcons = themeIcons; this.type = null;
    this.el = document.createElement('div'); this.el.className = 'build-tip'; document.body.appendChild(this.el);
  }
  html(type) {
    const f = this.flyout, d = BUILDINGS[type], theme = d.theme || 'forest', gold = f.game.wallet.gold;
    const fans = d.output ? Object.values(THEMES).flatMap(t => t.towns || []).filter(t => t.demand && t.demand[d.output]).map(t => t.name) : [];
    return `<div class="bt-head">${this.themeIcons[theme] ? `<img src="${this.themeIcons[theme]}" alt="">` : ''}<b>${d.name}</b><span class="bt-cost ${gold < buildCostOf(type) ? 'poor' : ''}">${buildCostOf(type)}G</span></div>
      <div class="bt-sub">${THEMES[theme].name} · ${ROLES[roleOf(d)]}</div>
      <div class="recipe big">${f.recipe(d)}</div>
      <div class="bt-place">📍 ${escapeHtml(d.placement)}</div>
      ${fans.length ? `<div class="bt-fans">★ ${fans.join(' · ')}에서 비싸게 팔려요</div>` : ''}
      ${gold < buildCostOf(type) ? `<div class="bt-warn">골드가 ${buildCostOf(type) - gold}G 모자라요</div>` : ''}`;
  }
  move(e) {
    const card = e.target.closest && e.target.closest('.tiny-card');
    if (!card) return this.hide();
    const type = card.dataset.type;
    if (type !== this.type) { this.type = type; this.el.innerHTML = this.html(type); this.el.classList.add('show'); }
    const pad = 16, w = this.el.offsetWidth, h = this.el.offsetHeight;
    let x = e.clientX + pad, y = e.clientY + pad;
    if (x + w > innerWidth - 6) x = e.clientX - pad - w;
    if (y + h > innerHeight - 6) y = Math.max(6, e.clientY - pad - h);
    this.el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  }
  hide() { if (this.type) { this.type = null; this.el.classList.remove('show'); } }
}

export class Flyout {
  constructor(root, { game, view, tools, thumbnails = {}, themeIcons = {}, onPick, onPickTrain, onClose }) {
    Object.assign(this, { game, view, tools, thumbnails, themeIcons });
    root.innerHTML = `<header class="fly-head"><h4 id="fly-title"></h4><button class="icon-btn" data-action="close" title="닫기 (Esc)">${icon('close')}</button></header><div class="fly-body" id="fly-body"></div>`;
    this.root = root; this.title = $('#fly-title', root); this.body = $('#fly-body', root);
    this.mode = null; this.patch = new Patch(this.body);
    this.palTab = 'produce';
    this.tip = new BuildTooltip(this, themeIcons);
    root.addEventListener('pointermove', e => this.tip.move(e));
    root.addEventListener('pointerleave', () => this.tip.hide());
    delegate(root, { close: () => onClose(this.mode), pick: d => onPick(d.type), pickTrain: d => onPickTrain(d.type), palTab: d => { this.palTab = d.tab; this.render(this.last); } });
  }

  attach({ inspector, routeList }) { this.inspector = inspector; this.routeList = routeList; }

  recipe(def) {
    const chip = k => `<i class="sw" style="background:${CARGO[k].color}"></i>${CARGO[k].name}`;
    if (def.kind === 'producer') return `→ ${chip(def.output)}`;
    if (def.kind === 'depot') return `2칸 거점 · 용량 ${def.capacityBase}`;
    if (Object.keys(def.inputs).length > 2) return Object.entries(def.inputs).map(([k, n]) => `${chip(k)}${n}`).join(' ') + ` → ${chip(def.output)}`;
    return Object.entries(def.inputs).map(([k, n]) => `${chip(k)}×${n}`).join(' + ') + ` → ${chip(def.output)}`;
  }

  paletteHtml(locked) {
    const gold = this.game.wallet.gold, sel = this.tools.build.type;
    const svc = this.game.services.build;
    // 역할별 탭(자원 생산 / 가공 / 제작 / 거점). 카드에는 어느 테마 건물인지 작게 표시
    const groups = new Map(Object.keys(ROLES).map(k => [k, []]));
    for (const type of BUILD_MENU.filter(t => svc.available(t))) groups.get(roleOf(BUILDINGS[type])).push(type);
    for (const [k, list] of [...groups]) if (!list.length) groups.delete(k);
    const card = type => {
      const d = BUILDINGS[type], lock = locked && !locked.build(type);
      return `<button class="card-btn tiny-card kind-${d.kind} ${sel === type ? 'on' : ''} ${gold < buildCostOf(type) ? 'poor' : ''} ${lock ? 'locked' : ''}" data-action="pick" data-type="${type}" data-ui="build:${type}">
        <img class="theme-ico" src="${this.themeIcons[d.theme || 'forest'] || ''}" alt=""><span class="pic" style="${this.thumbnails[type] ? `background-image:url(${this.thumbnails[type]})` : ''}"></span><b>${d.name}</b><span class="cost">${buildCostOf(type)}G</span></button>`;
    };
    if (locked && locked.focus) this.palTab = roleOf(BUILDINGS[locked.focus]); // 튜토리얼이 고르라는 건물의 탭으로
    if (!groups.has(this.palTab)) this.palTab = 'produce';
    const tabs = `<div class="pal-tabs">${[...groups.keys()].map(k => `<button class="${k === this.palTab ? 'on' : ''}" data-action="palTab" data-tab="${k}">${ROLES[k]} <small>${groups.get(k).length}</small></button>`).join('')}</div>`;
    return tabs + `<div class="palette grid3">${groups.get(this.palTab).map(card).join('')}</div>`;
  }

  trainPaletteHtml(locked) {
    const gold = this.game.wallet.gold, sel = this.tools.train.type, svc = this.game.services.train;
    return TRAIN_MENU.map(type => {
      const d = TRAIN_TYPES[type], cost = svc.cost(type), lock = locked && !locked.train(type);
      const tiers = d.tiers.map(t => `<span class="tier tier-${t}">${CARGO_TIERS[t]}</span>`).join('');
      return `<button class="card-btn train-card ${sel === type ? 'on' : ''} ${gold < cost ? 'poor' : ''} ${lock ? 'locked' : ''}" data-action="pickTrain" data-type="${type}" data-ui="train:${type}">
        <span class="pic loco-pic" style="--body:${d.body};--trim:${d.trim}"><i></i>${'<i></i>'.repeat(Math.min(d.cars, 4))}</span><b>${d.name}</b><span class="cost">${cost}G</span>
        <span class="recipe">${tiers}</span><small>${d.cars + MODS.trainCars}칸×${d.carCapacity} · 속도 ${+(d.speed * (1 + MODS.trainSpeed)).toFixed(2)}× · ${d.summary}</small></button>`;
    }).join('');
  }

  modeFor(routesOpen) {
    if (this.view.tool.id === 'build') return 'build';
    if (this.view.tool.id === 'train') return 'train';
    if (this.view.selection && this.inspector.content()) return 'inspect';
    return routesOpen ? 'routes' : null;
  }

  render(state) {
    this.last = state;
    const { routesOpen, locked } = state;
    const mode = this.modeFor(routesOpen);
    if (mode !== this.mode) {
      this.tip.hide();
      this.mode = mode; this.patch = new Patch(this.body); this.body.innerHTML = '';
      this.root.classList.toggle('open', !!mode);
      this.root.classList.remove('swap'); void this.root.offsetWidth; if (mode) this.root.classList.add('swap');
    }
    if (mode === 'build') { this.title.textContent = '건설할 건물'; this.patch.set(`<p class="fly-hint">카드에 마우스를 올리면 설명이 나와요 · 고른 뒤 지도에서 칸을 클릭하세요</p>${this.paletteHtml(locked)}`); }
    else if (mode === 'train') { this.title.textContent = '열차 종류'; const svc = this.game.services.train; this.patch.set(`<p class="fly-hint">고른 뒤 지도에서 노선(선로)을 클릭하세요<br>보유 <b>${svc.owned} / ${svc.fleetLimit}대</b> · 영토를 해금하면 한도 +2 · 왕복선 1대, 순환선은 3칸마다 1대</p><div class="palette">${this.trainPaletteHtml(locked)}</div>`); }
    else if (mode === 'inspect') { this.title.textContent = this.view.selection.kind === 'route' ? '노선 정보' : '건물 정보'; this.patch.set(this.inspector.content()); }
    else if (mode === 'routes') { this.title.textContent = '노선 목록'; this.patch.set(this.routeList.html()); }
  }
}
