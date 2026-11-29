import { icon } from './dom.js';
// 건물 설명 조각: 레시피 한 줄, 마우스를 올리면 커서 옆에 뜨는 설명 창.
// 선로·자원 칸 선택 메뉴(ContextMenu)에서 쓴다.
import { BUILDINGS, CARGO, THEMES, ROLES, roleOf } from '../core/config.js';
import { escapeHtml } from '../core/util.js';
import { buildCostOf } from '../core/skills.js';

export function recipeHtml(def) {
  const chip = k => `<i class="sw" style="background:${CARGO[k].color}"></i>${CARGO[k].name}`;
  if (def.kind === 'producer') return `→ ${chip(def.output)}`;
  if (def.kind === 'depot') return `2칸 거점 · 용량 ${def.capacityBase}`;
  if (def.kind === 'facility') return `대형 시설 · ${def.effect} (레벨마다)`;
  if (Object.keys(def.inputs).length > 2) return Object.entries(def.inputs).map(([k, n]) => `${chip(k)}${n}`).join(' ') + ` → ${chip(def.output)}`;
  const by = def.byproduct ? Object.keys(def.byproduct).map(k => ` + ${chip(k)}`).join('') : '';
  return Object.entries(def.inputs).map(([k, n]) => `${chip(k)}×${n}`).join(' + ') + ` → ${chip(def.output)}${by}`;
}

// 이 상품을 비싸게 사는 마을 이름들
export function fansOf(cargo) {
  return Object.values(THEMES).flatMap(t => t.towns || []).filter(t => t.demand && t.demand[cargo]).map(t => t.name);
}

export class BuildTooltip {
  constructor({ game, themeIcons, selector = '[data-tip-type]' }) {
    Object.assign(this, { game, themeIcons, selector }); this.key = null;
    this.el = document.createElement('div'); this.el.className = 'build-tip'; document.body.appendChild(this.el);
  }
  html(type, reason) {
    const d = BUILDINGS[type], theme = d.theme || 'forest', gold = this.game.wallet.gold, cost = buildCostOf(type);
    const fans = d.output ? fansOf(d.output) : [];
    return `<div class="bt-head">${this.themeIcons[theme] ? `<img src="${this.themeIcons[theme]}" alt="">` : ''}<b>${d.name}</b><span class="bt-cost ${gold < cost ? 'poor' : ''}">${cost}G</span></div>
      <div class="bt-sub">${THEMES[theme].name} · ${ROLES[roleOf(d)]}</div>
      <div class="recipe big">${recipeHtml(d)}</div>
      <div class="bt-place">${icon('pin')} ${escapeHtml(d.placement)}</div>
      ${fans.length ? `<div class="bt-fans">${icon('star')} ${fans.join(' · ')}에서 비싸게 팔려요</div>` : ''}
      ${reason ? `<div class="bt-warn">${escapeHtml(reason)}</div>` : ''}`;
  }
  move(e) {
    const el = e.target.closest && e.target.closest(this.selector);
    if (!el) return this.hide();
    const key = el.dataset.tipType + '|' + (el.dataset.tipReason || '');
    if (key !== this.key) { this.key = key; this.el.innerHTML = this.html(el.dataset.tipType, el.dataset.tipReason); this.el.classList.add('show'); }
    const pad = 18, w = this.el.offsetWidth, h = this.el.offsetHeight;
    let x = e.clientX + pad, y = e.clientY + pad;
    if (x + w > innerWidth - 6) x = e.clientX - pad - w;
    if (y + h > innerHeight - 6) y = Math.max(6, e.clientY - pad - h);
    this.el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  }
  hide() { if (this.key) { this.key = null; this.el.classList.remove('show'); } }
}
