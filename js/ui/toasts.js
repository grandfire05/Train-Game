// 알림 쌓기. tone: good | bad | warn | info
import { escapeHtml } from '../core/util.js';

export class Toasts {
  constructor(el) { this.el = el; this.lastText = ''; this.lastAt = 0; }
  show(text, tone = 'info', ms = 2600) {
    const now = performance.now();
    if (text === this.lastText && now - this.lastAt < 600) return;
    this.lastText = text; this.lastAt = now;
    const node = document.createElement('div');
    node.className = `toast ${tone}`;
    node.innerHTML = escapeHtml(text);
    this.el.appendChild(node);
    while (this.el.children.length > 4) this.el.firstChild.remove();
    requestAnimationFrame(() => node.classList.add('in'));
    setTimeout(() => { node.classList.remove('in'); setTimeout(() => node.remove(), 300); }, ms);
  }
}
