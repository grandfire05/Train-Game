import { ERAS, dateText } from '../core/config.js';
// 낮밤 시계(연출용)와 게임 안 확인 창.
import { $, Patch, delegate, icon } from './dom.js';
import { formatGold } from '../core/util.js';

export class DayBar {
  // v5.0 낮밤은 연출만: N일차 · 낮/밤 아이콘 · 하루 진행 막대 (누를 것 없음)
  constructor(root, { game, onContinent = () => {} }) { this.root = root; this.game = game; this.patch = new Patch(root); delegate(root, { cont: d => onContinent(+d.n) }); }
  render() {
    const c = this.game.cycle, night = c.isNight, pct = Math.round(c.t / c.length * 100);
    this.root.classList.toggle('night', night);
    const era = ERAS[(this.game.eras.current) - 1];
    this.patch.set(`<b class="db-era">${dateText(c.day)}</b><span class="db-day">${era.name} ${icon(night ? 'moon' : 'sun')}</span><div class="db-bar"><i style="width:${pct}%"></i></div>${this.game.world.continentCount > 1 ? `<div class="db-cont">${Array.from({ length: this.game.world.continentCount }, (_, i) => `<button data-action="cont" data-n="${i + 1}" title="${ERAS[i].continent}으로 이동">${ERAS[i].continent.replace(/ 대륙$/, '')}</button>`).join('')}</div>` : ''}`);
  }
}

// 게임 안 확인 창 (브라우저 confirm은 아티팩트 안에서 막힐 수 있어서 직접 그린다)
export class ConfirmDialog {
  constructor(root) {
    this.root = root;
    delegate(root, { yes: () => { this.toggle(false); this.onYes && this.onYes(); }, no: () => this.toggle(false) });
    root.addEventListener('pointerdown', e => { if (e.target === root) this.toggle(false); });
  }
  get open() { return !this.root.hidden; }
  toggle(force) { this.root.hidden = force === undefined ? !this.root.hidden : !force; }
  ask({ title, text, yes = '확인', danger = false }, onYes) {
    this.onYes = onYes;
    this.root.innerHTML = `<div class="modal-card cf-card"><header><h3>${title}</h3></header><p class="cf-text">${text}</p>
      <div class="modal-foot"><button class="btn" data-action="no">취소</button><button class="btn ${danger ? 'danger' : 'primary'}" data-action="yes">${yes}</button></div></div>`;
    this.toggle(true);
  }
}
