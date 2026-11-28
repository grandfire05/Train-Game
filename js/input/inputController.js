// 마우스·키보드 → 지도 버튼, 카메라 이동, 현재 도구로 전달. 규칙 판단은 하지 않는다.
export class InputController {
  constructor({ canvas, camera, world, view, tip, onKey, hitTest }) {
    Object.assign(this, { canvas, camera, world, view, tip, onKey, hitTest });
    this.drag = null; this.keys = new Set(); this.mouse = null;
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    canvas.addEventListener('pointerdown', e => this.down(e));
    window.addEventListener('pointermove', e => this.move(e));
    window.addEventListener('pointerup', e => this.up(e));
    canvas.addEventListener('pointerleave', () => { this.view.hover = null; this.view.hoverButton = null; this.tip.hide(); });
    canvas.addEventListener('wheel', e => { e.preventDefault(); const p = this.local(e); camera.zoomAt(p[0], p[1], e.deltaY < 0 ? 1.12 : 1 / 1.12); }, { passive: false });
    window.addEventListener('keydown', e => this.keyDown(e));
    window.addEventListener('keyup', e => this.keys.delete(e.key.toLowerCase()));
    window.addEventListener('blur', () => this.keys.clear());
  }

  local(e) { const r = this.canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  plane(e) { const [x, y] = this.local(e); return this.camera.toPlane(x, y); }
  tileAt(e) { const [pi, pj] = this.plane(e); return this.world.tileAt(Math.floor(pi), Math.floor(pj)); }

  down(e) {
    const [x, y] = this.local(e);
    const button = e.button === 0 ? this.hitTest(x, y) : null;
    if (button) { button.action(); this.drag = null; return; }
    const tile = this.tileAt(e), tool = this.view.tool;
    if (e.button === 2 && tool.cancel()) return;
    const consumed = e.button === 0 && tool.pointerDown(tile, this.plane(e));
    this.drag = { x: e.clientX, y: e.clientY, moved: false, button: e.button, consumed };
  }

  move(e) {
    this.mouse = e;
    const over = e.target === this.canvas;
    this.view.hover = over ? this.tileAt(e) : null;
    const [x, y] = over ? this.local(e) : [-1, -1];
    this.view.hoverButton = over ? this.hitTest(x, y) : null;
    this.canvas.style.cursor = this.view.hoverButton ? 'pointer' : this.view.tool.cursor();
    if (this.drag && !this.drag.consumed) {
      const dx = e.clientX - this.drag.x, dy = e.clientY - this.drag.y;
      if (this.drag.moved || Math.abs(dx) + Math.abs(dy) > 4) { this.drag.moved = true; this.camera.panBy(dx, dy); this.drag.x = e.clientX; this.drag.y = e.clientY; }
    }
    if (this.drag && this.drag.consumed) this.view.tool.pointerMove(this.view.hover, over ? this.plane(e) : null);
    this.refreshTip();
  }

  up(e) {
    const d = this.drag; this.drag = null;
    if (!d) return;
    const tool = this.view.tool;
    if (d.consumed) { tool.pointerUp(this.view.hover); this.refreshTip(); return; }
    if (!d.moved && d.button === 0 && e.target === this.canvas) tool.click(this.tileAt(e), { x: e.clientX, y: e.clientY });
    this.refreshTip();
  }

  refreshTip() {
    const e = this.mouse;
    if (!e || e.target !== this.canvas || (this.drag && this.drag.moved)) return this.tip.hide();
    const btn = this.view.hoverButton;
    this.tip.show(btn ? btn.tip : this.view.tool.tooltip(this.view.hover), e.clientX, e.clientY);
  }

  keyDown(e) {
    if (e.target.closest && e.target.closest('input,textarea')) return;
    this.keys.add(e.key.toLowerCase());
    if (this.onKey(e)) e.preventDefault();
  }

  update(dt) {
    const s = 600 * dt, k = this.keys;
    let dx = 0, dy = 0;
    if (k.has('a') || k.has('arrowleft')) dx += s;
    if (k.has('d') || k.has('arrowright')) dx -= s;
    if (k.has('w') || k.has('arrowup')) dy += s;
    if (k.has('s') || k.has('arrowdown')) dy -= s;
    if (dx || dy) this.camera.panBy(dx, dy);
  }
}
