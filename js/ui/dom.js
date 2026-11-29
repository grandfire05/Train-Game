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

// v7.1 창 끌어 옮기기: handleSel 부분을 잡고 끌면 움직이고, 크기가 바뀌거나 창이 줄어도 화면 안에 머문다
const clampN = (v, a, b) => Math.max(a, Math.min(v, Math.max(a, b)));
export function place(el, x, y) {
  el.style.left = `${clampN(x, 8, innerWidth - el.offsetWidth - 8)}px`;
  el.style.top = `${clampN(y, 8, innerHeight - el.offsetHeight - 8)}px`;
}
export function keepInView(el) { if (el.hidden || !el.style.left) return; const r = el.getBoundingClientRect(); place(el, r.left, r.top); }
export function draggable(el, handleSel) {
  let st = null;
  el.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !e.target.closest(handleSel) || e.target.closest('button,input,select,a,[data-action]')) return;
    const r = el.getBoundingClientRect();
    st = { dx: e.clientX - r.left, dy: e.clientY - r.top };
    el.setPointerCapture(e.pointerId); el.classList.add('dragging'); e.preventDefault();
  });
  el.addEventListener('pointermove', e => { if (st) place(el, e.clientX - st.dx, e.clientY - st.dy); });
  const end = () => { if (st) { st = null; el.classList.remove('dragging'); } };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => keepInView(el)).observe(el);
  addEventListener('resize', () => keepInView(el));
}

export const ICONS = {
  container: '<path d="M3 7h18v11H3zM7 7v11M11 7v11M15 7v11M19 7v11"/>',
  crane: '<path d="M6 21V4h2v17M4 21h6M8 5h13M8 5l4 4M18 5v6M16.5 11h3v2.5h-3z"/>',
  bearing: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5"/><circle cx="12" cy="6.3" r="1.3"/><circle cx="17.7" cy="12" r="1.3"/><circle cx="12" cy="17.7" r="1.3"/><circle cx="6.3" cy="12" r="1.3"/>',
  engine: '<path d="M4 10h3V7h8l2 3h3v7h-3l-2 2H8l-1-2H4zM9 7V4h4v3M2 12v3"/>',
  tractor: '<circle cx="7" cy="16" r="4"/><circle cx="18" cy="17" r="2.5"/><path d="M4 12V6h6l2 6h7v4M12 12h3"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  plug: '<path d="M9 3v5M15 3v5M6 8h12v3a6 6 0 01-12 0zM12 17v4"/>',
  pole: '<path d="M12 3v18M6 6h12M8 10h8M6 6v2M18 6v2M8 10v1.5M16 10v1.5M9 21h6"/>',
  drop: '<path d="M12 3s6 7 6 11a6 6 0 01-12 0c0-4 6-11 6-11z"/>',
  tire: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 3v5M12 16v5M3 12h5M16 12h5"/>',
  road: '<path d="M8 3L4 21M16 3l4 18M12 4v3M12 10v4M12 17v3"/>',
  leaf: '<path d="M5 19c0-9 6-14 15-14 0 9-5 15-14 15M5 19l7-7"/>',
  anchor: '<circle cx="12" cy="5" r="2"/><path d="M12 7v14M8 11h8M4 14c0 4 4 7 8 7s8-3 8-7"/>',
  ship: '<path d="M3 15l2 5h14l2-5zM6 15V9h12v6M9 9V5h6v4"/>',
  tank: '<rect x="3" y="6" width="18" height="9" rx="4.5"/><path d="M12 3v3M4 18h16"/><circle cx="7.5" cy="19" r="1.5"/><circle cx="16.5" cy="19" r="1.5"/>',
  wopen: '<path d="M3 9h18l-1.5 7h-15zM3 9l2-3h14l2 3"/><circle cx="7.5" cy="18.5" r="1.5"/><circle cx="16.5" cy="18.5" r="1.5"/>',
  box: '<path d="M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  wrench: '<path d="M14.7 6.3a4 4 0 00-5.4 5.4L3.5 17.5l3 3 5.8-5.8a4 4 0 005.4-5.4l-2.6 2.6-2.6-.4-.4-2.6z"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 00-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0012 3z"/>',
  flask: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 002 3h10a2 2 0 002-3l-5-9V3M7.5 15h9"/>',
  map: '<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15"/>',
  flag: '<path d="M5 21V4M5 4h12l-2.5 4L17 12H5"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z"/>',
  wagon: '<rect x="3" y="6" width="18" height="10" rx="1"/><path d="M3 11h18"/><circle cx="7.5" cy="18.5" r="1.6"/><circle cx="16.5" cy="18.5" r="1.6"/>',
  fast: '<path d="M3 8h8M2 12h10M3 16h8M14 5l7 7-7 7"/>',
  warehouse: '<path d="M3 21V9l9-5 9 5v12M7 21v-8h10v8M7 17h10"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  ruler: '<path d="M3 17L17 3l4 4L7 21zM7.5 12.5l2 2M10.5 9.5l2 2M13.5 6.5l2 2"/>',
  office: '<path d="M4 21V5l8-3v19M12 9h8v12M8 8v.01M8 12v.01M8 16v.01M16 13v.01M16 17v.01M2 21h20"/>',
  tree: '<path d="M12 2l6 8.5h-3l4 6.5H5l4-6.5H6zM12 17v5"/>',
  mountain: '<path d="M2 20l7-12 4 6 3-4 6 10z"/>',
  dune: '<path d="M2 18c4-6 8-6 12 0M10 14.5c3-5 8-6 12-2M2 21h20"/>',
  bridge: '<path d="M2 9h20M4 9v11M20 9v11M4 16c3-4.5 13-4.5 16 0M9 9v3.5M15 9v3.5"/>',
  log: '<path d="M5 8h11a4 4 0 010 8H5a4 4 0 010-8zM16 8a4 4 0 000 8"/><circle cx="16" cy="12" r="1"/>',
  volcano: '<path d="M2 21l6-10h8l6 10zM9.5 11L11 7h2l1.5 4M12 4V2M9 4.5l-1-1.5M15 4.5l1-1.5"/>',
  hub: '<path d="M3 9l9-6 9 6M5 9v10M9.5 9v10M14.5 9v10M19 9v10M3 21h18"/>',
  check: '<path d="M4 12.5l5 5L20 6.5"/>',
  pin: '<path d="M12 21s-7-6.5-7-12a7 7 0 0114 0c0 5.5-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  pick: '<path d="M14 10L4 20M3.5 9.5C7 5 14 3.5 20.5 6M14.5 3.5c2.5 3.5 4 10.5-.5 14"/>',
  chart: '<path d="M5 20V11M11 20V5M17 20v-7M2 20h20"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
  factory: '<path d="M3 21V11l6-4v4l6-4v4l6-4v14zM7 17h2M12 17h2M17 17h2"/>',
  sparkle: '<path d="M12 3l1.8 5.4L19 10l-5.2 1.6L12 17l-1.8-5.4L5 10l5.2-1.6zM19 17l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>',
  select: '<path d="M5 3l14 8-6 1.5L10 19z"/>',
  track: '<path d="M7 3v18M17 3v18M5 7h14M5 12h14M5 17h14"/>',
  build: '<path d="M3 11l9-7 9 7M5 10v10h14V10M10 20v-6h4v6"/>',
  train: '<path d="M6 4h12v11H6zM6 10h12M9 18l-2 3M15 18l2 3M9 15h.01M15 15h.01"/>',
  demolish: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
  undo: '<path d="M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3"/>',
  routes: '<path d="M4 6h10a4 4 0 010 8H8a4 4 0 000 8h12"/>',
  help: '<path d="M9.5 9a2.5 2.5 0 115 0c0 2-2.5 2-2.5 4M12 17h.01"/><circle cx="12" cy="12" r="9"/>',
  skills: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 002 3h10a2 2 0 002-3l-5-9V3M7.5 15h9"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  sound: '<path d="M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 010 6M18.5 6.5a8 8 0 010 11"/>',
  mute: '<path d="M4 9v6h4l5 4V5L8 9zM16 9l5 6M21 9l-5 6"/>',
};

export const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true" class="ico">${ICONS[name]}</svg>`;
