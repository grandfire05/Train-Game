// 보조 패널들: 노선 목록, 다음 할 일 배너, 커서 툴팁, 도움말.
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
    });
  }
  html() {
    const rs = this.game.routes.connectedRoutes, loose = this.game.routes.routes.filter(r => !r.connected).length;
    if (!rs.length) return `<p class="empty">아직 노선이 없어요.<br>선로 도구(2)로 마을에서 드래그해 보세요.</p>${loose ? `<p class="note warn">마을과 끊긴 선로 묶음 ${loose}개</p>` : ''}`;
    const best = Math.max(1, ...rs.map(r => this.game.income.perMinute(r.id, r.createdAt)));
    return rs.map((r, n) => {
      const ipm = this.game.income.perMinute(r.id, r.createdAt);
      return `<button class="route-row" data-action="route" data-id="${r.id}">
        <span class="name">노선 ${n + 1} <em>${r.kindLabel}</em></span><span class="meta">${escapeHtml(r.hub.name)} · 열차 ${r.trains.length}/${r.maxTrains}${r.trains.some(t => t.waiting) ? ' · 대기 중' : ''}</span>
        <span class="amt">${formatGold(ipm)}G/분</span><span class="bar"><i style="width:${Math.round(ipm / best * 100)}%"></i></span></button>`;
    }).join('') + (loose ? `<p class="note warn">마을과 끊긴 선로 묶음 ${loose}개 — 마을까지 이어야 열차가 다녀요</p>` : '');
  }
}

export class GoalBanner {
  constructor(root, goals) { this.root = root; this.goals = goals; this.patch = new Patch(root); }
  render() {
    const g = this.goals.current(), p = this.goals.progress();
    this.root.hidden = !g;
    if (!g) return;
    this.patch.set(`<span class="step">${p.done + 1}/${p.total}</span><b>${escapeHtml(g.text)}</b><small>${escapeHtml(g.hint)}</small>`);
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
    root.innerHTML = `<div class="modal-card"><header><h3>조작 방법</h3><button class="icon-btn" data-action="close">${icon('close')}</button></header>
      <div class="help-grid">
        <div><kbd>1</kbd> 선택 · <kbd>2</kbd> 선로 · <kbd>3</kbd> 철거 · <kbd>K</kbd> 기술 · <kbd>Tab</kbd> 노선·목표·설정</div>
        <div><kbd>드래그</kbd>·<kbd>우클릭 드래그</kbd> 지도 이동 · <kbd>휠</kbd> 확대/축소 · <kbd>WASD</kbd> 이동</div>
        <div><kbd>Space</kbd> 낮: 일시정지 · 밤: 새 날 시작 · <kbd>Ctrl</kbd>+<kbd>Z</kbd> 되돌리기 · <kbd>Esc</kbd> 취소/선택 해제</div>
        <div><kbd>R</kbd> 저장소 방향 돌리기 · <kbd>M</kbd> UI 숨기기/보이기 (지도만 보기) · <kbd>H</kbd> 도움말</div>
      </div>
      <h4>선로와 노선</h4>
      <ul>
        <li>선로는 마을이나 기존 선로에서 드래그해 깔아요. 기존 선로에 이어 붙이면 <b>갈림길</b>, 가로지르면 <b>교차로</b>가 돼요.</li>
        <li><b>마을에 닿은 선로 묶음 하나가 노선 하나</b>예요. 열차는 마을에서 나와 모든 갈래를 돈 뒤 마을로 돌아와요.</li>
        <li>교차로에서는 다른 열차가 지나가는 동안 기다려요. 갈림길이 있는 노선은 <b>도는 방향</b>을 바꿀 수 있어요.</li>
        <li>철거 도구로 선로를 누른 채 끌면 선로를 따라 여러 칸을 한 번에 걷어내요. 고리 중간을 끊으면 왕복 노선이 돼요.</li>
      </ul>
      <h4>건물과 경제</h4>
      <ul>
        <li><b>칸을 클릭하면 메뉴</b>가 떠요. 선로 칸 → 열차 넣기·건설, 자원 칸 → 생산 건물, 빈 땅 → 저장소, 막힌 땅 → 지형 정리.</li>
        <li>생산 건물은 <b>자원 칸</b>에 짓고, <b>바로 옆으로 선로</b>(직선·커브 상관없이)가 지나가야 자원을 실어요.</li>
        <li>가공·제작 건물은 <b>직선 선로 위</b>에 짓고 선로가 건물을 관통해요.</li>
        <li>마을마다 <b>좋아하는 화물(★)</b>이 있고, 몰아 팔면 시세가 내려가요. 저장소로 노선끼리 화물을 주고받아요.</li>
        <li>숲 구역을 다 사면 <b>새 구역 방향</b>을 고르고 그 자리에 생길 지형을 직접 골라요.</li>
        <li><b>하루 = 낮 + 밤.</b> 낮(2분 30초)에는 열차가 달리며 돈을 벌고, 짓기는 못 해요. 낮이 끝나면 유지비(열차·선로·건물)를 내고 밤이 돼요.</li>
        <li><b>밤</b>에는 시간이 멈춰요. 선로·건물·열차·땅·지형 정리를 마음껏 한 뒤 [새 날 시작](Space).</li>
        <li>철거는 <b>전액 환불</b>. 진행은 자동 저장되고, 게임을 꺼 둔 동안에는 시간이 흐르지 않아요.</li>
      </ul>
      <div class="modal-foot"><button class="btn danger" data-action="reset">처음부터 다시 하기</button></div></div>`;
    delegate(root, {
      close: () => this.toggle(false),
      reset: (d, el) => { if (el.dataset.armed) onReset(); else { el.dataset.armed = '1'; el.textContent = '정말요? 한 번 더 누르면 초기화돼요'; } },
    });
    root.addEventListener('pointerdown', e => { if (e.target === root) this.toggle(false); });
  }
  toggle(force) { this.root.hidden = force === undefined ? !this.root.hidden : !force; }
  get open() { return !this.root.hidden; }
}
