// 작은 DOM 도우미. 화면 조각은 문자열 템플릿으로 만들고, 바뀔 때만 교체한다.
export const $ = (sel, root = document) => root.querySelector(sel);

// innerHTML을 바뀔 때만 교체 (버튼 깜빡임·클릭 손실 방지)
export class Patch {
  constructor(el) { this.el = el; this.last = null; }
  set(html) { if (html !== this.last) { this.el.innerHTML = html; this.last = html; } }
}

// data-action 클릭을 handler 맵으로 위임. pointerdown을 써서 다시 그려져도 클릭이 사라지지 않게 한다.
export function delegate(root, handlers) {
  root.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    const el = e.target.closest('[data-action]');
    if (!el || !root.contains(el) || el.disabled) return;
    const fn = handlers[el.dataset.action];
    if (fn) { e.preventDefault(); fn(el.dataset, el); }
  });
}

export const ICONS = {
  select: '<path d="M5 3l14 8-6 1.5L10 19z"/>',
  track: '<path d="M7 3v18M17 3v18M5 7h14M5 12h14M5 17h14"/>',
  build: '<path d="M3 11l9-7 9 7M5 10v10h14V10M10 20v-6h4v6"/>',
  train: '<path d="M6 4h12v11H6zM6 10h12M9 18l-2 3M15 18l2 3M9 15h.01M15 15h.01"/>',
  demolish: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
  undo: '<path d="M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3"/>',
  routes: '<path d="M4 6h10a4 4 0 010 8H8a4 4 0 000 8h12"/>',
  help: '<path d="M9.5 9a2.5 2.5 0 115 0c0 2-2.5 2-2.5 4M12 17h.01"/><circle cx="12" cy="12" r="9"/>',
  skills: '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.8 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  sound: '<path d="M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 010 6M18.5 6.5a8 8 0 010 11"/>',
  mute: '<path d="M4 9v6h4l5 4V5L8 9zM16 9l5 6M21 9l-5 6"/>',
};

export const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true" class="ico">${ICONS[name]}</svg>`;
