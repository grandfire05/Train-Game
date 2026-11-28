// 낮·밤 화면: 위 가운데 하루 막대(낮 남은 시간 / 밤의 [새 날 시작] 버튼), 하루가 끝날 때 정산 카드.
import { $, Patch, delegate } from './dom.js';
import { formatGold } from '../core/util.js';

export class DayBar {
  constructor(root, { game, onStart }) {
    this.game = game; this.root = root; this.patch = new Patch(root);
    delegate(root, { start: () => onStart() });
  }
  render() {
    const c = this.game.cycle;
    this.root.classList.toggle('night', c.isNight);
    if (c.isDay) {
      const s = Math.ceil(c.remaining), mm = Math.floor(s / 60), ss = String(s % 60).padStart(2, '0');
      this.patch.set(`<span class="db-ico">☀</span><div class="db-main"><b>${c.day}일차 · 낮</b><small>열차가 달리며 돈을 벌어요 · 짓기는 밤에</small>
        <div class="db-bar"><i style="width:${Math.round(c.progress * 100)}%"></i></div></div><span class="db-time">${mm}:${ss}</span>`);
    } else {
      const up = c.upkeep();
      this.patch.set(`<span class="db-ico">🌙</span><div class="db-main"><b>${c.day}일차 · 밤</b><small>시간이 멈췄어요 · 선로·건물·열차·땅을 꾸며요 · 내일 밤 유지비 약 ${formatGold(up.total)}G</small></div>
        <button class="btn primary db-start" data-action="start" data-ui="day:start">☀ ${c.day}일차 시작 <kbd>Space</kbd></button>`);
    }
  }
}

// 하루 정산 카드
export class DayReport {
  constructor(root, { onClose }) {
    this.root = root;
    delegate(root, { close: () => { this.toggle(false); onClose && onClose(); } });
    root.addEventListener('pointerdown', e => { if (e.target === root) { this.toggle(false); onClose && onClose(); } });
  }
  get open() { return !this.root.hidden; }
  toggle(force) { this.root.hidden = force === undefined ? !this.root.hidden : !force; }
  show(r) {
    const good = r.net >= 0;
    this.root.innerHTML = `<div class="modal-card dr-card"><header><h3>🌙 ${r.day}일차 정산</h3></header>
      <div class="dr-body">
        <div class="dr-row big"><span>오늘 번 돈</span><b class="plus">+${formatGold(r.earned)}G</b></div>
        <div class="dr-sub">유지비</div>
        ${r.upkeep.items.map(x => `<div class="dr-row"><span>${x.label}</span><b class="minus">−${formatGold(x.amount)}G</b></div>`).join('')}
        <div class="dr-row total"><span>순이익</span><b class="${good ? 'plus' : 'minus'}">${good ? '+' : '−'}${formatGold(Math.abs(r.net))}G</b></div>
        <div class="dr-row"><span>보유 골드</span><b>${formatGold(r.gold)}G</b></div>
        ${r.gold < 0 ? '<p class="dr-warn">빚이 생겼어요! 갚을 때까지 아무것도 살 수 없어요. 돈이 안 되는 열차나 건물을 정리해 보세요.</p>' : !good ? '<p class="dr-warn">오늘은 손해예요. 유지비보다 벌이가 적은 노선을 살펴보세요.</p>' : ''}
      </div>
      <div class="modal-foot"><button class="btn primary" data-action="close" data-ui="report:close">밤 시작 · 꾸미기</button></div></div>`;
    this.toggle(true);
  }
}
