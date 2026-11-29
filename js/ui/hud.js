// 전체 화면 지도 위에 떠 있는 UI 조각들.
//  InfoBar   : 왼쪽 위 한 줄 — 골드·분당·화물칸·영토·개척권·연구
//  SpeedBar  : 왼쪽 아래 — 일시정지 / 1× / 3× / 5×
//  ToolDock  : 가운데 아래 — 둥근 버튼 [선택] [선로] [철거] [기술]
//  SidePanel : Tab으로 여닫는 감독 수첩(1927년 가죽 장부) — 오른쪽 아래에서 올라온다. 노선 / 프로젝트 / 점검 책갈피. 열리면 다른 UI는 화면 밖으로 밀려남
//  InfoDock  : 무언가를 고르면 오른쪽에 뜨는 정보 창
//  ExplorePicker : 새 구역 방향을 누르면 뜨는 지형 고르기 창
import { STATS } from '../core/stats.js';
import { CARGO, dateText } from '../core/config.js';
import { $, Patch, delegate, icon } from './dom.js';
import { THEMES, BUILDINGS, BUILD_MENU, RESOURCES } from '../core/config.js';
import { formatGold, escapeHtml } from '../core/util.js';

export class InfoBar {
  constructor(root, { game, onSkills }) {
    this.game = game;
    root.innerHTML = `<div class="ib-money" id="ib-money" title="보유 골드"><b id="ib-gold">0</b><span>G</span></div>
      <div class="ib-stats">
        <span title="최근 1분 수익"><small>분당</small><b><i id="ib-income">0</i>G</b></span>
        <span title="가진 화물칸 / 전체 한도"><small>화물칸</small><b id="ib-trains">0</b></span>
        <span title="보유 영토"><small>영토</small><b id="ib-land">1</b></span>
        <span title="개척권: 영토 1칸 해금. 납품 프로젝트 완성마다 +1"><small>개척권</small><b id="ib-permit">0</b></span>
        <button class="ib-points" data-action="skills" data-ui="skills" title="연구 포인트 (K: 연구)"><small>연구</small><b id="ib-points">0</b></button>
      </div>`;
    this.moneyEl = $('#ib-money', root); this.goldEl = $('#ib-gold', root); this.incomeEl = $('#ib-income', root);
    this.trainsEl = $('#ib-trains', root); this.landEl = $('#ib-land', root); this.permitEl = $('#ib-permit', root); this.pointsEl = $('#ib-points', root); this.pointsBtn = $('.ib-points', root);
    this.shown = game.wallet.gold;
    delegate(root, { skills: () => onSkills() });
  }
  bump(tone = 'up') { this.moneyEl.classList.remove('bump', 'down'); void this.moneyEl.offsetWidth; this.moneyEl.classList.add(tone === 'down' ? 'down' : 'bump'); }
  update(dt) {
    const g = this.game, target = g.wallet.gold, diff = target - this.shown;
    this.shown = Math.abs(diff) < 0.5 ? target : this.shown + diff * Math.min(1, dt * 9);
    this.goldEl.textContent = formatGold(Math.round(this.shown));
    this.incomeEl.textContent = formatGold(g.income.perMinute());
    this.trainsEl.textContent = `${g.services.train.owned}/${g.services.train.limit}칸`;
    const pm = g.territories.permits; this.landEl.textContent = g.world.ownedCount(); this.permitEl.textContent = pm; this.permitEl.classList.toggle('hot', pm > 0);
    const pts = g.skills.points;
    this.pointsEl.textContent = pts;
    this.pointsBtn.classList.toggle('ready', g.skills.anyLearnable());
  }
}

export const SPEEDS = [1, 3, 5];
export class SpeedBar {
  constructor(root, { game, onSpeed }) {
    this.game = game;
    root.innerHTML = `<button data-action="speed" data-v="0" title="일시정지 (Space)">${icon('pause')}</button>`
      + SPEEDS.map(v => `<button data-action="speed" data-v="${v}" data-ui="speed:${v}">${v}×</button>`).join('');
    this.root = root;
    delegate(root, { speed: d => onSpeed(+d.v) });
  }
  locked() { return false; } // v5.0 배속은 처음부터 모두 사용
  render() {
    const c = this.game.clock;
    for (const b of this.root.children) {
      const v = +b.dataset.v, lock = this.locked(v);
      b.classList.toggle('on', v === 0 ? c.paused : !c.paused && c.speed === v);
      b.classList.toggle('lock', !!lock);
      b.title = v === 0 ? '일시정지 (Space)' : `${v}× 속도`;
    }
  }
}

const DOCK = [
  { id: 'select', label: '선택', key: '1' },
  { id: 'track', label: '선로', key: '2' },
  { id: 'demolish', label: '철거', key: '3' },
  { id: 'skills', label: '연구', key: 'K' },
  { id: 'undo', label: '되돌리기', key: 'Ctrl Z' },
];
export class ToolDock {
  constructor(root, { onTool, onSkills, onUndo }) {
    const act = id => id === 'skills' || id === 'undo' ? id : 'tool';
    root.innerHTML = DOCK.map(t => `<button class="dock-btn ${t.id === 'undo' ? 'small' : ''}" data-action="${act(t.id)}" data-id="${t.id}" data-ui="${t.id === 'skills' || t.id === 'undo' ? `dock:${t.id}` : `tool:${t.id}`}" title="${t.label} (${t.key})">
      <span class="dock-ring">${icon(t.id)}</span><b>${t.label}</b><kbd>${t.key}</kbd>${t.id === 'skills' ? '<em class="dock-badge" hidden></em>' : ''}</button>`).join('');
    this.root = root; this.badge = $('.dock-badge', root);
    delegate(root, { tool: d => onTool(d.id), skills: () => onSkills(), undo: () => onUndo() });
    this.undoBtn = root.querySelector('[data-id="undo"]');
  }
  update({ tool, locked, points, learnable, skillsOpen, canUndo }) {
    this.undoBtn.classList.toggle('locked', !canUndo || !!locked);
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
  constructor(root, { game, routeList, sound, onUndo }) {
    Object.assign(this, { root, game, routeList, sound }); this.tab = 'routes';
    root.innerHTML = `<div class="nb-cover"><nav class="nb-tabs" id="sp-tabs"></nav><div class="nb-strap"></div>
      <div class="nb-page"><div class="nb-head"><span class="nb-title">철도 감독 수첩</span><span id="ph-clock"></span></div>
      <div class="sp-body" id="sp-body"></div>
      <button class="nb-close" data-action="close" title="닫기 (Tab)">수첩 덮기 · Tab</button></div></div>`;
    this.tabs = new Patch($('#sp-tabs', root)); this.body = new Patch($('#sp-body', root)); this.clock = $('#ph-clock', root);
    delegate(root, {
      close: () => this.toggle(false), tab: d => { this.tab = d.tab; sound.play('click'); this.render(); },
      undo: () => onUndo(),
    });
  }
  get open() { return this.root.classList.contains('open'); }
  // 수첩을 펴면 다른 UI는 모두 화면 밖으로 (지도만 보는 모드)
  toggle(force) { const v = force === undefined ? !this.open : force; this.root.classList.toggle('open', v); document.body.classList.toggle('phone-open', v); if (v) this.render(); }

  render() {
    if (!this.open) return;
    const g = this.game;
    const c = g.cycle;
    this.clock.textContent = `${dateText(c.day)} · ${c.isDay ? '낮' : '밤'}`;
    const issues = g.audit ? g.audit.issues : [];
    const tabs = [['routes', '노선', 'routes'], ['goals', '프로젝트', 'skills'], ['stats', '통계', 'routes'], ['check', `점검${issues.length ? ` ${issues.length}` : ''}`, 'help']]; // 설정은 Esc로 따로 (v4.5)
    this.tabs.set(tabs.map(([k, n]) => `<button class="${k === this.tab ? 'on' : ''}" data-action="tab" data-tab="${k}">${n}</button>`).join(''));
    let html = '';
    if (this.tab === 'routes') {
      html = `<h4 class="sp-title">노선 목록 <small>누르면 그 노선으로 이동</small></h4>${this.routeList.html()}`;
    } else if (this.tab === 'goals') {
      const towns = g.registry.cities().filter(c => c.anchor.owned).sort((a, b) => b.projectProgress() - a.projectProgress());
      const proj = towns.map(c => {
        const p = c.project, pct = Math.round(c.projectProgress() * 100);
        return `<li data-action="city" data-i="${c.anchor.i}" data-j="${c.anchor.j}"><b>${escapeHtml(c.name)} <small>Lv${c.cityLevel + 1}</small></b><span>${p.n + 1}단계 · ${escapeHtml(p.name)}</span><div class="sp-pbar"><i style="width:${pct}%"></i></div><em>${pct}%</em></li>`;
      }).join('');
      const cur = g.goals.current();
      html = `<h4 class="sp-title">${icon('box')} 납품 프로젝트 <small>완성하면 마을 Lv+1 · 연구 포인트 +1 · 개척권 +1</small></h4>
        ${cur && cur.hint ? `<p class="sp-hint">${icon('bulb')} ${escapeHtml(cur.hint)}</p>` : ''}<ul class="sp-proj">${proj}</ul>`;
    } else if (this.tab === 'stats') {
      // v6.1 생산 통계: 최근 1분, 화물별 생산·사용·판매, 남음(+)/부족(−)
      const tierOrder = { raw: 0, processed: 1, product: 2 };
      const keys = STATS.keys('made', 'used', 'sold').filter(k => CARGO[k]).sort((a, b) => (tierOrder[CARGO[a].tier] - tierOrder[CARGO[b].tier]) || CARGO[a].name.localeCompare(CARGO[b].name));
      const f = v => v < 0.05 ? '<i>·</i>' : v < 10 ? v.toFixed(1) : Math.round(v);
      const rows = keys.map(k => {
        const m = STATS.perMin('made', k), u = STATS.perMin('used', k), s = STATS.perMin('sold', k), net = m - u - s;
        const cls = Math.abs(net) < 0.3 ? 'even' : net > 0 ? 'plus' : 'minus';
        return `<tr><td><span class="st-sw" style="background:${CARGO[k].color}"></span>${escapeHtml(CARGO[k].name)}</td><td>${f(m)}</td><td>${f(u)}</td><td>${f(s)}</td><td class="${cls}">${Math.abs(net) < 0.3 ? '0' : (net > 0 ? '+' : '−') + f(Math.abs(net))}</td></tr>`;
      }).join('');
      html = `<h4 class="sp-title">${icon('chart')} 생산 통계 <small>최근 1분 · 분당 개수</small></h4>` + (keys.length
        ? `<table class="st-tbl"><thead><tr><th>화물</th><th>생산</th><th>사용</th><th>판매</th><th>남음</th></tr></thead><tbody>${rows}</tbody></table>
           <p class="st-note"><b class="plus">+</b> 쌓이는 중 (남는 화물) · <b class="minus">−</b> 재고를 깎아 먹는 중 (모자람)</p>`
        : '<p class="sp-allgood">아직 기록이 없어요. 생산 건물을 지어 보세요.</p>');
    } else if (this.tab === 'check') {
      // v5.0 실시간 공장 점검: 최근 약 90초 동안 많이 쉰 건물
      html = `<h4 class="sp-title">${icon('wrench')} 공장 점검 <small>최근 많이 쉰 건물 · 누르면 그 건물로</small></h4>` + (issues.length
        ? `<ul class="sp-check">${issues.map((x, i) => `<li data-action="issue" data-idx="${i}"><span class="dr-tag">${escapeHtml(x.tag)}</span><b>${escapeHtml(x.b.name)}</b><small>${escapeHtml(x.text)}</small><em>${escapeHtml(x.hint)}</em></li>`).join('')}</ul>`
        : `<p class="sp-allgood">${icon('sparkle')} 지금은 모든 건물이 잘 돌아가요</p>`);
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
    const ex = this.game.expansion, dir = ex.directionTo(bi, bj);
    const cards = ex.themesLeft(bi).map(k => {
      const th = THEMES[k];
      const res = Object.keys(th.gen.resources).map(r => RESOURCES[r].name);
      const builds = BUILD_MENU.filter(t => BUILDINGS[t].theme === k).map(t => BUILDINGS[t].name);
      return `<button class="ex-card" data-action="pick" data-theme="${k}" style="--land:${th.land[0]}">
        <span class="ex-top">${this.themeIcons[k] ? `<img src="${this.themeIcons[k]}" alt="">` : ''}<b>${th.name}</b></span>
        <span class="ex-row"><small>자원</small>${res.join(' · ')}</span>
        <span class="ex-row"><small>건물</small>${builds.join(' · ')}</span>
        <span class="ex-row"><small>마을</small>${th.towns.map(t => t.name).slice(0, th.townsPerBlock || th.towns.length).join(' · ')}</span></button>`;
    }).join('');
    this.root.innerHTML = `<div class="modal-card ex-modal"><header><h3>${icon('compass')} ${dir} 개척할 지형 고르기</h3><button class="icon-btn" data-action="close">${icon('close')}</button></header>
      <p class="ex-note">고른 지형이 이 자리에 생겨요. 한 번 고르면 바꿀 수 없고, 같은 지형은 한 번만 고를 수 있어요. 땅은 지금처럼 한 칸씩 사서 넓혀요.</p>
      <div class="ex-grid">${cards}</div></div>`;
    this.toggle(true);
  }
}

