import { STATS } from '../core/stats.js';
// 보조 패널들: 노선 목록, 다음 할 일 배너, 커서 툴팁, 도움말.
import { CARGO, dateText } from '../core/config.js';
import { $, Patch, delegate, icon } from './dom.js';
import { formatGold, escapeHtml } from '../core/util.js';

export class RouteList {
  constructor(root, { game, view, camera }) {
    this.game = game; this.view = view;
    delegate(root, {
      route: d => {
        const r = game.routes.routeById(+d.id);
        if (!r) return;
        view.select({ kind: 'route', ref: r });
        const ts = [...r.tiles], mid = ts[Math.floor(ts.length / 2)];
        camera.centerOn(mid.i + 0.5, mid.j + 0.5);
      },
      // 수첩 점검 탭: 막힌 건물로
      issue: d => {
        const x = game.audit && game.audit.issues[+d.idx];
        if (!x) return;
        view.select({ kind: 'building', ref: x.b });
        camera.centerOn(...x.b.center);
      },
      // 수첩의 납품 프로젝트 줄을 누르면 그 마을로
      city: d => {
        const c = game.registry.cities().find(x => x.anchor.i === +d.i && x.anchor.j === +d.j);
        if (!c) return;
        view.select({ kind: 'building', ref: c });
        camera.centerOn(...c.center);
      },
    });
  }
  html() {
    const rs = this.game.routes.connectedRoutes, loose = this.game.routes.routes.filter(r => !r.connected).length;
    if (!rs.length) return `<p class="empty">아직 노선이 없어요.<br>선로 도구(2)로 마을에서 드래그해 보세요.</p>${loose ? `<p class="note warn">마을과 끊긴 선로 묶음 ${loose}개</p>` : ''}`;
    const best = Math.max(1, ...rs.map(r => this.game.income.perMinute(r.id, r.createdAt)));
    return rs.map((r, n) => {
      const ipm = this.game.income.perMinute(r.id, r.createdAt);
      return `<button class="route-row" data-action="route" data-id="${r.id}">
        <span class="name">노선 ${n + 1} <em>${r.kindLabel}</em></span><span class="meta">${escapeHtml(r.hub.name)} · 열차 ${r.trains.length}대${r.trains.some(t => t.waiting) ? ' · 대기 중' : ''}</span>
        <span class="amt">${formatGold(ipm)}G/분 · 운반 ${Math.round(STATS.perMin('moved', r.id))}/분</span><span class="bar"><i style="width:${Math.round(ipm / best * 100)}%"></i></span></button>`;
    }).join('') + (loose ? `<p class="note warn">마을과 끊긴 선로 묶음 ${loose}개 — 마을까지 이어야 열차가 다녀요</p>` : '');
  }
}

// v5.5 지금 할 일 = 가장 많이 진행된 마을의 납품 프로젝트 (누르면 그 마을로)
export class GoalBanner {
  // viewContinent: 지금 화면에 보이는 대륙 번호 (그 대륙 마을의 프로젝트를 보여 줌)
  constructor(root, goals, onCity = () => {}, viewContinent = () => 0) {
    this.root = root; this.goals = goals; this.patch = new Patch(root); this.viewContinent = viewContinent;
    root.addEventListener('click', () => { const g = this.goals.current(this.viewContinent()); if (g) onCity(g.city); });
    root.title = '누르면 그 마을로';
  }
  render() {
    const g = this.goals.current(this.viewContinent());
    this.root.hidden = !g;
    if (!g) return;
    const items = g.items.map(x => `<span class="gb-it ${x.got >= x.n ? 'ok' : ''}"><i style="background:${CARGO[x.k].color}"></i>${escapeHtml(CARGO[x.k].name)} ${x.got}/${x.n}</span>`).join('');
    this.patch.set(`<span class="step">${icon('box')} ${g.pct}%</span><b>${escapeHtml(g.city.name)} · ${escapeHtml(g.project.name)}</b>
      <div class="gb-items">${items}</div>${g.hint ? `<small>${icon('bulb')} ${escapeHtml(g.hint)}</small>` : ''}`);
  }
}

export class CursorTip {
  constructor(root) { this.root = root; this.patch = new Patch(root); }
  show(tip, x, y) {
    if (!tip) { this.root.hidden = true; return; }
    this.root.hidden = false;
    this.root.className = `cursor-tip ${tip.tone || ''}`;
    this.patch.set(`<b>${escapeHtml(tip.title)}</b>${tip.lines.map(l => `<span>${escapeHtml(l)}</span>`).join('')}`);
    const w = this.root.offsetWidth, h = this.root.offsetHeight, pw = window.innerWidth, ph = window.innerHeight;
    this.root.style.left = Math.min(x + 18, pw - w - 8) + 'px';
    this.root.style.top = Math.min(y + 18, ph - h - 8) + 'px';
  }
  hide() { this.root.hidden = true; }
}

export class HelpModal {
  constructor(root, { onReset }) {
    this.root = root;
    const key = (ks, label) => `<div class="hk-row"><span class="hk-keys">${ks.map(k => `<kbd>${k}</kbd>`).join('<em>+</em>')}</span><span>${label}</span></div>`;
    const group = (title, rows) => `<section class="hk-group"><h5>${title}</h5>${rows.join('')}</section>`;
    const cell = (tile, menu) => `<tr><th>${tile}</th><td>${menu}</td></tr>`;
    root.innerHTML = `<div class="modal-card help-card"><header><h3>조작 방법</h3><button class="icon-btn" data-action="close">${icon('close')}</button></header>
      <div class="help-body">
      <h4>단축키</h4>
      <div class="hk-grid">
        ${group('도구', [key(['1'], '선택'), key(['2'], '선로 깔기'), key(['3'], '철거'), key(['K'], '연구'), key(['Ctrl', 'Z'], '되돌리기')])}
        ${group('지도', [key(['드래그'], '지도 이동'), key(['W', 'A', 'S', 'D'], '지도 이동'), key(['휠'], '확대 · 축소'), key(['R'], '저장소 방향 돌리기')])}
        ${group('시간', [key(['Space'], '일시정지'), key(['1×·3×·5×'], '왼쪽 아래 배속 버튼')])}
        ${group('화면', [key(['Tab'], '감독 수첩 (노선·프로젝트·점검)'), key(['M'], 'UI 숨기기 · 보이기'), key(['H'], '조작 방법'), key(['Esc'], '닫기 · 아무것도 없으면 설정')])}
      </div>
      <h4>공장 흐름</h4>
      <div class="hf-flow">
        <div class="hf-step night"><b>${icon('pick')} 생산</b><span>자원 칸에 생산 건물</span><small>바로 옆으로 선로가 지나가게</small></div><i>→</i>
        <div class="hf-step day"><b>${icon('gear')} 가공 · 제작</b><span>선로 위에 공장</span><small>열차가 재료를 넣고 완성품을 실어 가요</small></div><i>→</i>
        <div class="hf-step pay"><b>${icon('box')} 납품</b><span>마을에 실어다 주기</span><small>골드 + 납품 프로젝트 진행</small></div>
      </div>
      <h4>칸을 클릭하면</h4>
      <table class="help-tbl"><tbody>
        ${cell('선로', '<b>열차</b> 새 열차 · 화물칸 −/+ · 열차마다 <b>운행 설정</b>(정거장마다 싣기·내리기·팔기·넣기·꺼내기·건너뛰기 + 화물 고르기) · 방향 바꾸기 · 건설 · 노선 정보')}
        ${cell('자원 칸', '생산 건물 짓기')}
        ${cell('빈 땅', '저장소 짓기')}
        ${cell('막힌 땅', '지형 통과 연구를 하면 그 위로 선로 (건물은 불가)')}
        ${cell('건물', '업그레이드 · 철거')}
      </tbody></table>
      <h4>알아 두면 좋은 규칙</h4>
      <div class="help-rules">
        <div><b>${icon('box')} 납품 프로젝트</b><span>마을이 원하는 화물을 채우면 Lv+1 · 연구 포인트 +1</span></div>
        <div><b>${icon('wrench')} 공장 점검</b><span>막힌 건물 위에 주황 ! · 수첩 「점검」 탭에서 이유와 해결 힌트</span></div>
        <div><b>노선</b><span>마을·저장소에 닿은 선로 묶음 하나 = 노선 하나</span></div>
        <div><b>생산 건물</b><span>자원 칸에 짓고, 바로 옆에 선로</span></div>
        <div><b>가공·제작</b><span>직선 선로 위에 지어요 (선로가 관통)</span></div>
        <div><b>화물칸</b><span>무개차(원자재 10) · 유개차(무엇이든 6) · 탱크차(액체 10, 연구) · 노선 경로 1칸당 1칸 · 싣고 내린 만큼 역에 정차</span></div>
        <div><b>마을 ${icon('star')}</b><span>좋아하는 화물은 비싸게, 몰아 팔면 시세 ↓</span></div>
        <div><b>철거</b><span>전액 환불 · 끌면 여러 칸 한 번에</span></div>
        <div><b>새 구역</b><span>숲을 다 사면 방향과 지형을 골라 개척</span></div>
        <div><b>저장</b><span>자동 저장 · 꺼 둔 동안 시간은 안 흘러요</span></div>
      </div>
      </div>
      </div>`;
    delegate(root, {
      close: () => this.toggle(false),
      reset: (d, el) => { if (el.dataset.armed) onReset(); else { el.dataset.armed = '1'; el.textContent = '정말요? 한 번 더 누르면 초기화돼요'; } },
    });
    root.addEventListener('pointerdown', e => { if (e.target === root) this.toggle(false); });
  }
  toggle(force) { this.root.hidden = force === undefined ? !this.root.hidden : !force; }
  get open() { return !this.root.hidden; }
}

// ── 설정 (Esc) ──
// 열린 창이 하나도 없을 때 Esc를 누르면 뜬다. 소리·조작 방법·처음부터 다시 하기.
// 낮에 열면 게임을 잠깐 멈추고, 닫으면 원래 상태로 (배경음악은 계속)
export class SettingsMenu {
  constructor(root, { game, sound, music, onHelp, onReset, onToggle }) {
    Object.assign(this, { root, game, sound, music, onToggle });
    this.patch = null;
    root.innerHTML = `<div class="modal-card set-card"><header><h3>설정</h3><button class="icon-btn" data-action="close" title="닫기 (Esc)">${icon('close')}</button></header><div class="set-body" id="set-body"></div></div>`;
    this.body = root.querySelector('#set-body');
    delegate(root, {
      close: () => this.toggle(false), resume: () => this.toggle(false),
      music: () => { music.toggle(); sound.play('click'); this.render(); },
      sound: () => { sound.toggle(); sound.play('click'); this.render(); },
      help: () => { this.toggle(false); onHelp(); },
      eras: () => { this.view = 'eras'; sound.play('click'); this.render(); },
      back: () => { this.view = 'main'; this.render(); },
      reset: () => { this.toggle(false); onReset(); },
    });
    root.addEventListener('input', e => { const el = e.target.closest && e.target.closest('[data-vol]'); if (!el) return; music.setVolume(el.value / 100); const o = el.parentElement.querySelector('output'); if (o) o.textContent = `${el.value}%`; });
    root.addEventListener('pointerdown', e => { if (e.target === root) this.toggle(false); });
  }
  get open() { return !this.root.hidden; }
  toggle(force) {
    const v = force === undefined ? !this.open : force;
    if (v === this.open) return;
    const clock = this.game.clock;
    if (v) { this.view = 'main'; this.wasPaused = clock.paused; clock.paused = true; } else if (this.wasPaused !== undefined) { clock.paused = this.wasPaused; this.wasPaused = undefined; }
    this.root.hidden = !v;
    if (v) { this.render(); const c = this.root.firstElementChild; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); }
    this.onToggle && this.onToggle(v);
  }
  render() {
    if (this.view === 'eras') {
      const h = this.game.eras.history();
      this.body.innerHTML = `<section class="set-sec"><h5>시대 연표</h5>
        ${h.map(x => `<div class="set-row era-row ${x.now ? 'now' : ''}"><span>${x.name}${x.now ? ' <em>지금</em>' : ''}</span><span>${x.from}부터 · ${x.days}일</span></div>`).join('')}
        <p class="set-hint">오늘은 ${dateText(this.game.cycle.day)} · 다음 시대는 연구 창 가운데 「다음 시대」에서 넘어가요</p></section>
        <button class="btn set-btn" data-action="back">← 설정으로</button>`;
      return;
    }
    const m = this.music, sd = this.sound, vol = Math.round(m.volume * 100);
    const sw = (on, action) => `<button class="set-switch ${on ? 'on' : ''}" data-action="${action}" role="switch" aria-checked="${on}"><i></i><span>${on ? '켜짐' : '꺼짐'}</span></button>`;
    this.body.innerHTML = `
      <section class="set-sec"><h5>소리</h5>
        <div class="set-row"><span>배경음악</span>${sw(m.on, 'music')}</div>
        <div class="set-row"><span>음악 음량</span><div class="set-vol"><input type="range" min="0" max="100" step="5" value="${vol}" data-vol ${m.on ? '' : 'disabled'}><output>${vol}%</output></div></div>
        <div class="set-row"><span>효과음</span>${sw(!sd.muted, 'sound')}</div>
        <p class="set-hint">배경음악은 배속·일시정지와 상관없이 계속 흘러요</p>
      </section>
      <section class="set-sec"><h5>게임</h5>
        <button class="btn set-btn" data-action="eras">${icon('clock')} 시대 연표</button>
        <button class="btn set-btn" data-action="help">${icon('help')} 조작 방법 <kbd>H</kbd></button>
        <button class="btn danger set-btn" data-action="reset">처음부터 다시 하기</button>
      </section>
      <button class="btn primary set-resume" data-action="resume">계속하기 <kbd>Esc</kbd></button>`;
  }
}
