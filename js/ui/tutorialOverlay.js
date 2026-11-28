// 체험형 튜토리얼 화면: 지도 위 안내 카드 + 눌러야 할 버튼을 반짝이는 테두리와 통통 튀는 화살표로 가리킨다.
// 진행 판정과 행동 제한은 TutorialService가 맡고, 여기서는 보여주기만 한다 (SRP).
import { $, Patch, delegate } from './dom.js';
import { escapeHtml } from '../core/util.js';

export class TutorialOverlay {
  constructor(root, { tutorial, onSkip, onButton }) {
    this.tutorial = tutorial; this.root = root; this.patch = new Patch(root); this.lastId = null;
    this.pointer = document.createElement('div'); this.pointer.className = 'tut-pointer'; this.pointer.hidden = true;
    this.pointer.innerHTML = '<span>여기!</span>';
    document.body.appendChild(this.pointer);
    delegate(root, { skip: () => onSkip(), next: () => onButton() });
  }

  render() {
    const t = this.tutorial, s = t.step;
    document.body.classList.toggle('tutorial', !!s);
    for (const el of document.querySelectorAll('.tut-target')) el.classList.remove('tut-target');
    if (!s) { this.root.hidden = true; this.pointer.hidden = true; this.lastId = null; return; }
    this.root.hidden = false;
    const p = t.progress, modal = !!s.button;
    this.root.classList.toggle('modal', modal);
    this.patch.set(`
      <div class="tut-card">
        <div class="tut-top"><span class="tut-step">${p.at} / ${p.total}</span>
          <span class="tut-dots">${Array.from({ length: p.total }, (_, k) => `<i class="${k < p.at - 1 ? 'done' : k === p.at - 1 ? 'now' : ''}"></i>`).join('')}</span>
          ${s.id === 'done' ? '' : '<button class="tut-skip" data-action="skip">건너뛰기</button>'}</div>
        <b>${escapeHtml(s.title)}</b><p>${escapeHtml(s.text)}</p>
        ${modal ? `<button class="btn primary tut-go" data-action="next">${escapeHtml(s.button)}</button>` : ''}
      </div>`);
    if (s.id !== this.lastId) { this.lastId = s.id; this.root.classList.remove('pop'); void this.root.offsetWidth; this.root.classList.add('pop'); }
    this.placePointer(s);
  }

  // 지금 눌러야 할 UI 요소 찾기: 도구 버튼 → (건설 탭이 열렸으면) 해당 건물 카드
  target(s) {
    const builds = s.builds && s.builds[0];
    if (builds && (s.id === 'pickMine' || s.id === 'pickSmelter')) {
      const card = $(`[data-ui="build:${builds}"]`);
      if (card && card.offsetParent) return card;
    }
    const train = s.trains && s.trains[0];
    if (train) {
      const card = $(`[data-ui="train:${train}"]`);
      if (card && card.offsetParent) return card.classList.contains('on') ? null : card;
    }
    return s.ui ? $(`[data-ui="${s.ui}"]`) : null;
  }

  placePointer(s) {
    const el = this.target(s);
    if (!el || el.classList.contains('on') && !s.builds && !s.trains) { this.pointer.hidden = true; return; }
    el.classList.add('tut-target');
    const r = el.getBoundingClientRect();
    this.pointer.hidden = false;
    this.pointer.style.left = `${r.left + r.width / 2}px`;
    this.pointer.style.top = `${r.top - 6}px`;
  }
}
