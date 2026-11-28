// 기술 창: 가운데에서 테마별 가지 9개가 방사형으로 뻗는다. 드래그로 이동, 휠로 확대.
// 칸을 누르면 오른쪽 칸에 자세한 효과와 '배우기' 버튼이 나온다.
import { $, Patch, delegate, icon } from './dom.js';
import { SKILLS, SKILL_BY_ID, SKILL_POINTS, SKILL_BRANCH_ORDER, effectText, effectTag } from '../core/skills.js';
import { THEMES } from '../core/config.js';
import { THEME_BADGE } from '../render/themeIcons.js';
import { escapeHtml } from '../core/util.js';

const SK_R0 = 150, SK_DR = 54, SK_LANE = 46;           // 첫 고리 반지름, 고리 간격, 가지 안 좌우 간격(px)
const SK_NODE_R = { minor: 16, key: 23, cap: 30 };
const SK_INK = '#2E241D';

// 칸 위치: 가지 각도 + 좌우 위치를 호 길이로 환산
function skLayout() {
  const pos = {}, n = SKILL_BRANCH_ORDER.length;
  SKILL_BRANCH_ORDER.forEach((theme, b) => {
    const axis = -Math.PI / 2 + b * 2 * Math.PI / n;
    pos[theme] = { axis };
    for (const s of SKILLS.filter(x => x.branch === theme)) {
      const r = SK_R0 + (s.layer - 1) * SK_DR, a = axis + s.lane * SK_LANE / r;
      pos[s.id] = [Math.cos(a) * r, Math.sin(a) * r];
    }
  });
  return pos;
}

export class SkillTreeModal {
  constructor(root, { skills, themeIcons = {}, onLearn }) {
    Object.assign(this, { root, skills, themeIcons });
    this.pos = skLayout();
    this.selected = 'forest.r';
    this.view = { cx: 0, cy: -330, scale: 0.85 };
    root.innerHTML = `<div class="modal-card skill-card"><header><h3>기술 연구</h3><span class="sk-points" id="sk-points"></span>
      <div class="sk-zoom"><button class="icon-btn" data-action="zoomIn" title="확대">＋</button><button class="icon-btn" data-action="zoomOut" title="축소">－</button><button class="icon-btn wide" data-action="fit" title="전체 보기">전체</button></div>
      <button class="icon-btn" data-action="close" title="닫기 (Esc)">${icon('close')}</button></header>
      <div class="sk-body"><div class="sk-map" id="sk-map"><svg id="sk-svg"><g id="sk-g"></g></svg><p class="sk-help">드래그: 이동 · 휠: 확대/축소 · 칸을 눌러 자세히</p></div><aside class="sk-side" id="sk-side"></aside></div></div>`;
    this.svg = $('#sk-svg', root); this.mapEl = $('#sk-map', root);
    this.g = new Patch($('#sk-g', root)); this.side = new Patch($('#sk-side', root));
    this.pointsEl = $('#sk-points', root);
    delegate(root, {
      close: () => this.toggle(false),
      learn: d => { onLearn(d.id); this.render(); },
      zoomIn: () => this.zoom(1.25), zoomOut: () => this.zoom(1 / 1.25),
      fit: () => { this.view = { cx: 0, cy: 0, scale: this.fitScale() }; this.applyView(); },
      pickBranch: d => { this.focusBranch(d.theme); },
    });
    root.addEventListener('pointerdown', e => { if (e.target === root) this.toggle(false); });
    this.bindPanZoom();
  }

  get open() { return !this.root.hidden; }
  toggle(force) {
    this.root.hidden = force === undefined ? !this.root.hidden : !force;
    if (this.open) { this.render(); requestAnimationFrame(() => this.applyView()); }
  }

  // ── 화면 이동·확대 ──
  fitScale() { const r = this.mapEl.getBoundingClientRect(); return Math.min(r.width, r.height) / 1720; }
  applyView() {
    const r = this.mapEl.getBoundingClientRect(), v = this.view;
    if (!r.width) return;
    const w = r.width / v.scale, h = r.height / v.scale;
    this.svg.setAttribute('viewBox', `${v.cx - w / 2} ${v.cy - h / 2} ${w} ${h}`);
  }
  toSvg(e) {
    const r = this.mapEl.getBoundingClientRect(), v = this.view;
    return [v.cx + (e.clientX - r.left - r.width / 2) / v.scale, v.cy + (e.clientY - r.top - r.height / 2) / v.scale];
  }
  zoom(f, at) {
    const v = this.view, s = Math.max(this.fitScale() * 0.9, Math.min(2.2, v.scale * f));
    if (at) { const [x, y] = at; v.cx = x - (x - v.cx) * v.scale / s; v.cy = y - (y - v.cy) * v.scale / s; }
    v.scale = s; this.applyView();
  }
  focusBranch(theme) {
    const a = this.pos[theme].axis, r = SK_R0 + 5.5 * SK_DR;
    this.view = { cx: Math.cos(a) * r, cy: Math.sin(a) * r, scale: 0.85 };
    this.selected = `${theme}.r`; this.applyView(); this.render();
  }
  bindPanZoom() {
    let drag = null;
    this.svg.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      drag = { x: e.clientX, y: e.clientY, cx: this.view.cx, cy: this.view.cy, moved: false, node: e.target.closest('[data-skill]') };
      this.svg.setPointerCapture(e.pointerId);
    });
    this.svg.addEventListener('pointermove', e => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
      if (drag.moved) { this.view.cx = drag.cx - dx / this.view.scale; this.view.cy = drag.cy - dy / this.view.scale; this.applyView(); }
    });
    this.svg.addEventListener('pointerup', () => {
      if (drag && !drag.moved && drag.node) { this.selected = drag.node.dataset.skill; this.render(); }
      drag = null;
    });
    this.svg.addEventListener('wheel', e => { e.preventDefault(); this.zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15, this.toSvg(e)); }, { passive: false });
  }

  state(s) {
    const sk = this.skills;
    if (sk.has(s.id)) return 'learned';
    if (!sk.branchOpen(s.branch)) return 'closed';
    if (s.from.length && !s.from.some(f => sk.has(f))) return 'locked';
    return sk.points >= s.cost ? 'ready' : 'poor';
  }

  svgHtml() {
    const sk = this.skills, P = this.pos, out = [], nodes = [];
    for (const theme of SKILL_BRANCH_ORDER) {
      const col = THEME_BADGE[theme], open = sk.branchOpen(theme), list = SKILLS.filter(s => s.branch === theme);
      const g = [];
      // 가운데 → 첫 칸 줄기
      const root = list[0], [rx, ry] = P[root.id], a = P[theme].axis;
      const trunkOn = sk.has(root.id);
      g.push(`<line x1="${Math.cos(a) * 80}" y1="${Math.sin(a) * 80}" x2="${rx}" y2="${ry}" class="sk-edge ${trunkOn ? 'on' : open ? 'next' : ''}" style="--c:${col}"/>`);
      for (const s of list) for (const f of s.from) {
        const [x1, y1] = P[f], [x2, y2] = P[s.id];
        const cls = sk.has(f) && sk.has(s.id) ? 'on' : sk.has(f) && open ? 'next' : '';
        g.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="sk-edge ${cls}" style="--c:${col}"/>`);
      }
      for (const s of list) {
        const st = this.state(s), [x, y] = P[s.id], R = SK_NODE_R[s.kind], sel = s.id === this.selected;
        const ico = s.kind !== 'minor' && this.themeIcons[theme]
          ? `<image href="${this.themeIcons[theme]}" x="${x - R * 0.72}" y="${y - R * 0.72}" width="${R * 1.44}" height="${R * 1.44}"/>`
          : `<text x="${x}" y="${y + 5}" class="sk-glyph">${effectTag(s.effects[0])}</text>`;
        nodes.push(`<g class="sk-n ${st} ${s.kind} ${sel ? 'sel' : ''}" data-skill="${s.id}" style="--c:${col}">
          ${sel ? `<circle cx="${x}" cy="${y}" r="${R + 7}" class="sk-sel"/>` : ''}<circle cx="${x}" cy="${y}" r="${R}" class="sk-dot"/>${ico}
          ${st === 'learned' ? '' : `<text x="${x + R * 0.8}" y="${y + R + 3}" class="sk-cost">${s.cost}</text>`}</g>`);
      }
      // 가지 끝 이름표
      const lr = SK_R0 + 11 * SK_DR + 52, c = Math.cos(a), sn = Math.sin(a), have = list.filter(s => sk.has(s.id)).length;
      const anchor = c > 0.3 ? 'start' : c < -0.3 ? 'end' : 'middle', lx = c * lr, ly = sn * lr + (sn < -0.3 ? -14 : sn > 0.3 ? 22 : 4);
      g.push(`<g class="sk-label ${open ? '' : 'closed'}" data-action="pickBranch" data-theme="${theme}" style="text-anchor:${anchor}"><text x="${lx}" y="${ly}">${open ? '' : '🔒 '}${THEMES[theme].name}</text>
        <text x="${lx}" y="${ly + 22}" class="sub">${open ? `${have}/${list.length}` : '구역을 열면 열려요'}</text></g>`);
      out.push(`<g class="sk-branch ${open ? '' : 'closed'}">${g.join('')}</g>`);
    }
    const center = `<g class="sk-center"><circle r="78"/><text y="-12" class="t">기술</text><text y="22" class="p">◆ ${sk.points}</text></g>`;
    return out.join('') + `<g class="sk-nodes">${nodes.join('')}</g>` + center;
  }

  sideHtml() {
    const sk = this.skills, s = SKILL_BY_ID[this.selected] || SKILLS[0], st = this.state(s), theme = s.branch;
    const kind = { minor: '일반', key: '핵심', cap: '가지 끝' }[s.kind];
    const fx = s.effects.map(e => `<li><span class="scope ${e.scope === 'global' ? 'g' : 't'}">${e.scope === 'global' ? '전체' : `${THEMES[e.scope].name} 전용`}</span>${escapeHtml(effectText(e))}</li>`).join('');
    const msg = { learned: '배운 기술이에요', ready: '', poor: `기술 포인트가 ${s.cost - sk.points} 모자라요`, locked: '선으로 이어진 앞 칸을 하나 먼저 배워야 해요', closed: `${THEMES[theme].name} 구역을 열면 이 가지가 열려요` }[st];
    const b = sk.breakdown();
    const branches = SKILL_BRANCH_ORDER.map(t => {
      const n = SKILLS.filter(x => x.branch === t && sk.has(x.id)).length, open = sk.branchOpen(t);
      return `<button class="sk-br ${open ? '' : 'closed'} ${t === theme ? 'on' : ''}" data-action="pickBranch" data-theme="${t}">${this.themeIcons[t] ? `<img src="${this.themeIcons[t]}" alt="">` : ''}<span>${THEMES[t].name}</span><em>${open ? `${n}/31` : '잠김'}</em></button>`;
    }).join('');
    return `<div class="sk-detail" style="--c:${THEME_BADGE[theme]}">
        <div class="sk-dh">${this.themeIcons[theme] ? `<img src="${this.themeIcons[theme]}" alt="">` : ''}<div><small>${THEMES[theme].name} 가지 · ${kind}</small><b>${escapeHtml(s.name)}</b></div></div>
        <ul class="sk-fx">${fx}</ul>
        ${st === 'learned' ? `<p class="sk-msg ok">✓ ${msg}</p>` : `<button class="btn primary sk-learn" data-action="learn" data-id="${s.id}" ${st === 'ready' ? '' : 'disabled'}>배우기 · ◆${s.cost}</button>${msg ? `<p class="sk-msg">${msg}</p>` : ''}`}
      </div>
      <div class="sk-brs">${branches}</div>
      <p class="sk-foot">포인트: 마을 레벨업 +${SKILL_POINTS.perCityLevel} · 목표 달성 +${SKILL_POINTS.perGoal} · 새 테마 구역 +${SKILL_POINTS.perNewTheme}
        <span>지금까지 ${sk.earned()} (마을 ${b.levels} · 목표 ${b.goals} · 구역 ${b.themes}) · 사용 ${sk.spent()}</span>배운 기술은 되돌릴 수 없어요.</p>`;
  }

  render() {
    this.pointsEl.innerHTML = `남은 포인트 <b>${this.skills.points}</b>`;
    this.g.set(this.svgHtml());
    this.side.set(this.sideHtml());
  }
}
