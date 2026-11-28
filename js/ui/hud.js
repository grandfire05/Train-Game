// 전체 화면 지도 위에 떠 있는 UI 조각들.
//  InfoBar   : 왼쪽 위 — 골드·분당 수익·열차·기술 포인트·영토
//  SpeedBar  : 왼쪽 아래 — 일시정지 / 1× / 3× / 5× (3×·5×는 기술로 해금)
//  ToolDock  : 가운데 아래 — 둥근 버튼 [선택] [선로] [철거] [기술]
//  SidePanel : Tab으로 여닫는 감독 수첩(1927년 가죽 장부) — 오른쪽 아래에서 올라온다. 노선 / 목표 / 설정 책갈피. 열리면 다른 UI는 화면 밖으로 밀려남
//  InfoDock  : 무언가를 고르면 오른쪽에 뜨는 정보 창
//  ExplorePicker : 새 구역 방향을 누르면 뜨는 지형 고르기 창
import { $, Patch, delegate, icon } from './dom.js';
import { THEMES, BUILDINGS, BUILD_MENU, RESOURCES } from '../core/config.js';
import { formatGold, escapeHtml } from '../core/util.js';

export class InfoBar {
  constructor(root, { game, onSkills }) {
    this.game = game;
    root.innerHTML = `<div class="ib-brand">순환선<small>1927 철도 경영</small></div>
      <div class="ib-money" id="ib-money"><span>보유 골드</span><b id="ib-gold">0</b></div>
      <div class="ib-stats">
        <span title="최근 1분 수익"><small>분당 수익</small><b><i id="ib-income">0</i>G</b></span>
        <span title="보유 열차 / 한도"><small>열차</small><b id="ib-trains">0</b></span>
        <span title="보유 영토"><small>영토</small><b id="ib-land">1</b></span>
        <button class="ib-points" data-action="skills" data-ui="skills" title="기술 (K)"><small>기술 포인트</small><b id="ib-points">0</b></button>
      </div>`;
    this.moneyEl = $('#ib-money', root); this.goldEl = $('#ib-gold', root); this.incomeEl = $('#ib-income', root);
    this.trainsEl = $('#ib-trains', root); this.landEl = $('#ib-land', root); this.pointsEl = $('#ib-points', root); this.pointsBtn = $('.ib-points', root);
    this.shown = game.wallet.gold;
    delegate(root, { skills: () => onSkills() });
  }
  bump(tone = 'up') { this.moneyEl.classList.remove('bump', 'down'); void this.moneyEl.offsetWidth; this.moneyEl.classList.add(tone === 'down' ? 'down' : 'bump'); }
  update(dt) {
    const g = this.game, target = g.wallet.gold, diff = target - this.shown;
    this.shown = Math.abs(diff) < 0.5 ? target : this.shown + diff * Math.min(1, dt * 9);
    this.goldEl.textContent = formatGold(Math.round(this.shown));
    this.incomeEl.textContent = formatGold(g.income.perMinute());
    this.trainsEl.textContent = `${g.routes.trainCount()}/${g.services.train.fleetLimit}`;
    this.landEl.textContent = g.world.ownedCount();
    const pts = g.skills.points;
    this.pointsEl.textContent = pts;
    this.pointsBtn.classList.toggle('ready', g.skills.anyLearnable());
  }
}

export const SPEEDS = [1, 3, 5];
const SPEED_LOCK = { 3: 'speed3', 5: 'speed5' };
export class SpeedBar {
  constructor(root, { game, onSpeed }) {
    this.game = game;
    root.innerHTML = `<button data-action="speed" data-v="0" title="일시정지 (Space)">${icon('pause')}</button>`
      + SPEEDS.map(v => `<button data-action="speed" data-v="${v}" data-ui="speed:${v}">${v}×</button>`).join('');
    this.root = root;
    delegate(root, { speed: d => onSpeed(+d.v) });
  }
  locked(v) { return SPEED_LOCK[v] && !this.game.skills.unlocked(SPEED_LOCK[v]); }
  render() {
    const c = this.game.clock;
    for (const b of this.root.children) {
      const v = +b.dataset.v, lock = this.locked(v);
      b.classList.toggle('on', v === 0 ? c.paused : !c.paused && c.speed === v);
      b.classList.toggle('lock', !!lock);
      b.title = v === 0 ? '일시정지 (Space)' : lock ? `${v}× — 기술 「${v === 3 ? '급행 운행' : '특급 운행'}」로 해금` : `${v}× 속도`;
    }
  }
}

const DOCK = [
  { id: 'select', label: '선택', key: '1' },
  { id: 'track', label: '선로', key: '2' },
  { id: 'demolish', label: '철거', key: '3' },
  { id: 'skills', label: '기술', key: 'K' },
];
export class ToolDock {
  constructor(root, { onTool, onSkills }) {
    root.innerHTML = DOCK.map(t => `<button class="dock-btn" data-action="${t.id === 'skills' ? 'skills' : 'tool'}" data-id="${t.id}" data-ui="${t.id === 'skills' ? 'dock:skills' : `tool:${t.id}`}" title="${t.label} (${t.key})">
      <span class="dock-ring">${icon(t.id)}</span><b>${t.label}</b><kbd>${t.key}</kbd>${t.id === 'skills' ? '<em class="dock-badge" hidden></em>' : ''}</button>`).join('');
    this.root = root; this.badge = $('.dock-badge', root);
    delegate(root, { tool: d => onTool(d.id), skills: () => onSkills() });
  }
  update({ tool, locked, points, learnable, skillsOpen }) {
    for (const b of this.root.querySelectorAll('[data-action="tool"]')) {
      b.classList.toggle('on', b.dataset.id === tool);
      b.classList.toggle('locked', !!locked && !locked.tool(b.dataset.id));
    }
    const sk = this.root.querySelector('[data-id="skills"]');
    sk.classList.toggle('on', skillsOpen); sk.classList.toggle('ready', learnable); sk.classList.toggle('locked', !!locked);
    this.badge.hidden = points <= 0; this.badge.textContent = points;
  }
}

// ── Tab 패널 ──
export class SidePanel {
  constructor(root, { game, routeList, sound, onUndo, onHelp, onReset }) {
    Object.assign(this, { root, game, routeList, sound }); this.tab = 'routes';
    root.innerHTML = `<div class="nb-cover"><nav class="nb-tabs" id="sp-tabs"></nav><div class="nb-strap"></div>
      <div class="nb-page"><div class="nb-head"><span class="nb-title">철도 감독 수첩</span><span id="ph-clock"></span></div>
      <div class="sp-body" id="sp-body"></div>
      <button class="nb-close" data-action="close" title="닫기 (Tab)">수첩 덮기 · Tab</button></div></div>`;
    this.tabs = new Patch($('#sp-tabs', root)); this.body = new Patch($('#sp-body', root)); this.clock = $('#ph-clock', root);
    delegate(root, {
      close: () => this.toggle(false), tab: d => { this.tab = d.tab; sound.play('click'); this.render(); },
      undo: () => onUndo(), help: () => onHelp(), reset: () => onReset(),
      sound: () => { sound.toggle(); sound.play('click'); this.render(); },
    });
  }
  get open() { return this.root.classList.contains('open'); }
  // 수첩을 펴면 다른 UI는 모두 화면 밖으로 (지도만 보는 모드)
  toggle(force) { const v = force === undefined ? !this.open : force; this.root.classList.toggle('open', v); document.body.classList.toggle('phone-open', v); if (v) this.render(); }

  render() {
    if (!this.open) return;
    const g = this.game;
    const c = g.cycle;
    this.clock.textContent = `${c.day}일차 · ${c.isDay ? '낮 ☀' : '밤 🌙'}`;
    const tabs = [['routes', '노선', 'routes'], ['goals', '목표', 'skills'], ['settings', '설정', 'help']];
    this.tabs.set(tabs.map(([k, n]) => `<button class="${k === this.tab ? 'on' : ''}" data-action="tab" data-tab="${k}">${n}</button>`).join(''));
    let html = '';
    if (this.tab === 'routes') {
      html = g.skills.unlocked('routes') ? `<h4 class="sp-title">노선 목록 <small>누르면 그 노선으로 이동</small></h4>${this.routeList.html()}`
        : `<div class="sp-locked">🔒<b>노선 목록</b><p>기술 「노선 관리」를 배우면 모든 노선의 수익과 열차를 한눈에 볼 수 있어요.</p></div>`;
    } else if (this.tab === 'goals') {
      const list = g.goals.list(), cur = g.goals.current();
      html = `<h4 class="sp-title">목표 <small>달성할 때마다 기술 포인트 +1</small></h4><ol class="sp-goals">${list.map(x => `<li class="${x.done ? 'done' : x === cur || (cur && x.id === cur.id) ? 'now' : ''}"><b>${escapeHtml(x.text)}</b><small>${escapeHtml(x.hint)}</small></li>`).join('')}</ol>`;
    } else {
      html = `<h4 class="sp-title">설정</h4><div class="sp-set">
        <button class="btn" data-action="sound">${icon(this.sound.muted ? 'mute' : 'sound')} 소리 ${this.sound.muted ? '켜기' : '끄기'}</button>
        <button class="btn" data-action="undo" ${g.undo.canUndo ? '' : 'disabled'}>${icon('undo')} 되돌리기 <kbd>Ctrl Z</kbd></button>
        <button class="btn" data-action="help">${icon('help')} 조작 방법 <kbd>H</kbd></button>
        <button class="btn danger" data-action="reset">처음부터 다시 하기</button></div>`;
    }
    this.body.set(html);
  }
}

// ── 오른쪽 정보 창 (선택한 건물·노선) ──
export class InfoDock {
  constructor(root, { view }) {
    this.root = root; this.view = view;
    root.innerHTML = `<button class="icon-btn dock-close" data-action="close" title="닫기 (Esc)">${icon('close')}</button><div class="id-body" id="id-body"></div>`;
    this.bodyEl = $('#id-body', root); this.patch = new Patch(this.bodyEl);
    delegate(root, { close: () => view.select(null) });
  }
  attach(inspector) { this.inspector = inspector; }
  render() {
    const html = this.view.selection ? this.inspector.content() : '';
    this.root.classList.toggle('open', !!html);
    if (html) this.patch.set(html);
  }
}

// ── 새 구역 지형 고르기 ──
export class ExplorePicker {
  constructor(root, { game, themeIcons, onPick }) {
    Object.assign(this, { root, game, themeIcons }); this.block = null;
    delegate(root, { close: () => this.toggle(false), pick: d => { const b = this.block; this.toggle(false); onPick(b.bi, b.bj, d.theme); } });
    root.addEventListener('pointerdown', e => { if (e.target === root) this.toggle(false); });
  }
  get open() { return !this.root.hidden; }
  toggle(force) { this.root.hidden = force === undefined ? !this.root.hidden : !force; }
  show(bi, bj) {
    this.block = { bi, bj };
    const ex = this.game.expansion, dir = ex.direction(bi, bj);
    const cards = ex.themesLeft().map(k => {
      const th = THEMES[k];
      const res = Object.keys(th.gen.resources).map(r => RESOURCES[r].name);
      const builds = BUILD_MENU.filter(t => BUILDINGS[t].theme === k).map(t => BUILDINGS[t].name);
      return `<button class="ex-card" data-action="pick" data-theme="${k}" style="--land:${th.land[0]}">
        <span class="ex-top">${this.themeIcons[k] ? `<img src="${this.themeIcons[k]}" alt="">` : ''}<b>${th.name}</b></span>
        <span class="ex-row"><small>자원</small>${res.join(' · ')}</span>
        <span class="ex-row"><small>건물</small>${builds.join(' · ')}</span>
        <span class="ex-row"><small>마을</small>${th.towns.map(t => t.name).slice(0, th.townsPerBlock || th.towns.length).join(' · ')}</span></button>`;
    }).join('');
    this.root.innerHTML = `<div class="modal-card ex-modal"><header><h3>🧭 ${dir}으로 개척할 지형 고르기</h3><button class="icon-btn" data-action="close">${icon('close')}</button></header>
      <p class="ex-note">고른 지형이 이 자리에 생겨요. 한 번 고르면 바꿀 수 없고, 같은 지형은 한 번만 고를 수 있어요. 땅은 지금처럼 한 칸씩 사서 넓혀요.</p>
      <div class="ex-grid">${cards}</div></div>`;
    this.toggle(true);
  }
}

