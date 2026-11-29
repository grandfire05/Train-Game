// 큰 순간 배너: 마을 레벨업(납품 완성) · 새 날 · 기술 습득 · 영토 해금.
// 화면 가운데 위에 잠깐 떠서 빛줄기와 함께 튀어 오르고 사라진다. 클릭을 막지 않는다.
// 여러 개가 한꺼번에 오면 줄 세워 하나씩 보여 준다.
import { escapeHtml } from '../core/util.js';

const STYLE = {
  levelup: { ms: 3000, cls: 'big' },
  unlock: { ms: 2600, cls: 'big' },
  skill: { ms: 1700, cls: 'small' },
  day: { ms: 1500, cls: 'day' },
};

export class Celebration {
  // canShow: 지금 띄워도 되나 (정산 카드가 떠 있으면 닫힐 때까지 기다림)
  constructor(root, { canShow = () => true } = {}) { this.root = root; this.queue = []; this.busy = false; this.canShow = canShow; }

  // kind: levelup | unlock | skill | day
  show({ kind = 'levelup', icon = '', title, sub = '', chips = [] }) {
    if (kind === 'day') this.queue = this.queue.filter(x => x.kind !== 'day'); // 날 배너는 최신 것만
    this.queue.push({ kind, icon, title, sub, chips });
    if (!this.busy) this.next();
  }

  next() {
    if (!this.queue.length) { this.busy = false; return; }
    this.busy = true;
    if (!this.canShow()) { setTimeout(() => this.next(), 300); return; }
    const it = this.queue.shift();
    const st = STYLE[it.kind] || STYLE.levelup;
    const el = document.createElement('div');
    el.className = `cele ${st.cls} ${it.kind}`;
    el.innerHTML = `<div class="cele-rays"></div><div class="cele-card">
        <span class="cele-ico">${it.icon}</span>
        <div class="cele-txt"><b>${escapeHtml(it.title)}</b>${it.sub ? `<small>${escapeHtml(it.sub)}</small>` : ''}</div>
        ${it.chips.length ? `<div class="cele-chips">${it.chips.map((c, i) => `<span style="--i:${i}">${escapeHtml(c)}</span>`).join('')}</div>` : ''}
      </div>`;
    this.root.appendChild(el);
    setTimeout(() => el.classList.add('out'), st.ms);
    setTimeout(() => { el.remove(); this.next(); }, st.ms + 380);
  }
}
