// 기술 창: 가운데 기본 10칸, 그 바깥으로 테마별 가지 9개가 방사형으로 뻗는다. 드래그로 이동, 휠로 확대.
// 아직 열리지 않은 가지는 무엇이 있는지 보이지 않는다(물음표 자리만).
// 칸에 마우스를 올리면 커서 옆에, 누르면 오른쪽 칸에 자세한 효과와 '배우기' 버튼이 나온다.
import { $, Patch, delegate, icon } from './dom.js';
import { SKILLS, SKILL_BY_ID, SKILL_POINTS, SKILL_BRANCH_ORDER, CORE_IDS, effectText, skillLines, skillTag } from '../core/skills.js';
import { THEMES } from '../core/config.js';
import { THEME_BADGE } from '../render/themeIcons.js';
import { escapeHtml } from '../core/util.js';

const SK_R0 = 300, SK_DR = 54, SK_LANE = 46;           // 첫 고리 반지름, 고리 간격, 가지 안 좌우 간격(px)
const SK_NODE_R = { minor: 16, key: 23, cap: 30, core: 24 };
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
  for (const s of SKILLS.filter(x => x.branch === 'core')) { const a = s.angle * Math.PI / 180; pos[s.id] = [Math.cos(a) * s.r, Math.sin(a) * s.r]; }
  return pos;
}

export class SkillTreeModal {
  constructor(root, { skills, themeIcons = {}, onLearn }) {
    Object.assign(this, { root, skills, themeIcons });
    this.pos = skLayout();
    this.selected = CORE_IDS[0];
    this.view = { cx: 0, cy: 0, scale: 1 };
    this.fitted = false;
    root.innerHTML = `<div class="modal-card skill-card"><header><h3>기술 연구</h3><span class="sk-points" id="sk-points"></span>
      <div class="sk-zoom"><button class="icon-btn" data-action="zoomIn" title="확대">＋</button><button class="icon-btn" data-action="zoomOut" title="축소">－</button><button class="icon-btn wide" data-action="fit" title="전체 보기">전체</button></div>
      <button class="icon-btn" data-action="close" title="닫기 (Esc)">${icon('close')}</button></header>
      <div class="sk-body"><div class="sk-map" id="sk-map"><svg id="sk-svg"><g id="sk-g"></g></svg><p class="sk-help">드래그: 이동 · 휠: 확대/축소 · 칸에 마우스를 올리면 설명, 누르면 배우기</p><div class="sk-hover" id="sk-hover" hidden></div></div><aside class="sk-side" id="sk-side"></aside></div></div>`;
    this.hoverEl = $('#sk-hover', root);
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
    if (this.open) {
      this.render();
      requestAnimationFrame(() => { if (!this.fitted) { this.fitted = true; this.view = { cx: 0, cy: 0, scale: this.startScale() }; } this.applyView(); });
    }
  }

  // ── 화면 이동·확대 ──
  fitScale() { const r = this.mapEl.getBoundingClientRect(); return Math.min(r.width, r.height) / 2060; }
  // 처음 열 때: 가운데 기본 칸과 열린 가지 첫머리가 보이게
  startScale() { const r = this.mapEl.getBoundingClientRect(); return Math.min(r.width, r.height) / 820; }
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
    if (theme === 'core' || !this.skills.branchOpen(theme)) { this.view = { cx: 0, cy: 0, scale: this.startScale() }; this.selected = CORE_IDS[0]; this.applyView(); this.render(); return; }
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
      this.hover(e, drag && drag.moved ? null : e.target.closest('[data-skill]'));
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
      if (drag.moved) { this.view.cx = drag.cx - dx / this.view.scale; this.view.cy = drag.cy - dy / this.view.scale; this.applyView(); }
    });
    this.svg.addEventListener('pointerup', () => {
      if (drag && !drag.moved && drag.node) { this.selected = drag.node.dataset.skill; this.render(); }
      drag = null;
    });
    this.svg.addEventListener('pointerleave', () => this.hover(null, null));
    this.svg.addEventListener('wheel', e => { e.preventDefault(); this.zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15, this.toSvg(e)); }, { passive: false });
  }

  // 칸 위에 마우스: 커서 옆에 이름·효과·값
  hover(e, node) {
    if (!node) { this.hoverEl.hidden = true; this.hoverId = null; return; }
    const s = SKILL_BY_ID[node.dataset.skill], st = this.state(s);
    if (this.hoverId !== s.id) {
      this.hoverId = s.id;
      const tag = { learned: '<em class="ok">✓ 배웠어요</em>', ready: '<em class="go">클릭해서 배우기</em>', poor: '<em>포인트 부족</em>', locked: '<em>앞 칸을 먼저</em>' }[st] || '';
      this.hoverEl.innerHTML = `<b>${escapeHtml(s.name)}</b><span class="c">◆${s.cost}</span>${skillLines(s).map(l => `<p>${escapeHtml(l)}</p>`).join('')}${tag}`;
    }
    this.hoverEl.hidden = false;
    const r = this.mapEl.getBoundingClientRect(), w = this.hoverEl.offsetWidth, h = this.hoverEl.offsetHeight;
    let x = e.clientX - r.left + 18, y = e.clientY - r.top + 14;
    if (x + w > r.width - 8) x = e.clientX - r.left - w - 18;
    if (y + h > r.height - 8) y = r.height - h - 8;
    this.hoverEl.style.transform = `translate(${x}px, ${y}px)`;
  }

  state(s) {
    const sk = this.skills;
    if (sk.has(s.id)) return 'learned';
    if (!sk.branchOpen(s.branch)) return 'closed';
    if (s.from.length && !s.from.some(f => sk.has(f))) return 'locked';
    return sk.points >= s.cost ? 'ready' : 'poor';
  }

  nodeHtml(s, col) {
    const st = this.state(s), [x, y] = this.pos[s.id], R = SK_NODE_R[s.kind], sel = s.id === this.selected;
    const ico = (s.kind === 'key' || s.kind === 'cap') && this.themeIcons[s.branch]
      ? `<image href="${this.themeIcons[s.branch]}" x="${x - R * 0.72}" y="${y - R * 0.72}" width="${R * 1.44}" height="${R * 1.44}"/>`
      : `<text x="${x}" y="${y + (s.kind === 'core' ? 6 : 5)}" class="sk-glyph ${s.kind}">${skillTag(s)}</text>`;
    return `<g class="sk-n ${st} ${s.kind} ${sel ? 'sel' : ''}" data-skill="${s.id}" data-ui="skill:${s.id}" style="--c:${col}">
      ${sel ? `<circle cx="${x}" cy="${y}" r="${R + 7}" class="sk-sel"/>` : ''}<circle cx="${x}" cy="${y}" r="${R}" class="sk-dot"/>${ico}
      ${st === 'learned' ? '' : `<text x="${x + R * 0.8}" y="${y + R + 3}" class="sk-cost">${s.cost}</text>`}
      ${s.kind === 'core' ? `<text x="${x}" y="${y + R + 17}" class="sk-name">${escapeHtml(s.name)}</text>` : ''}</g>`;
  }

  svgHtml() {
    const sk = this.skills, P = this.pos, out = [], nodes = [];
    // 가운데 기본 칸
    const coreCol = '#D6B25E', core = SKILLS.filter(s => s.branch === 'core'), cg = [];
    for (const s of core) {
      const [x2, y2] = P[s.id];
      const links = s.from.length ? s.from : [null];
      for (const f of links) {
        const [x1, y1] = f ? P[f] : [x2 * 78 / Math.hypot(x2, y2), y2 * 78 / Math.hypot(x2, y2)];
        const cls = (f ? sk.has(f) : true) && sk.has(s.id) ? 'on' : (f ? sk.has(f) : true) ? 'next' : '';
        cg.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="sk-edge ${cls}" style="--c:${coreCol}"/>`);
      }
      nodes.push(this.nodeHtml(s, coreCol));
    }
    out.push(`<g class="sk-branch core">${cg.join('')}</g>`);
    // 테마 가지: 열린 것만 내용을 그리고, 닫힌 것은 물음표 자리만
    for (const theme of SKILL_BRANCH_ORDER) {
      const col = THEME_BADGE[theme], open = sk.branchOpen(theme), list = SKILLS.filter(s => s.branch === theme), a = P[theme].axis;
      const [rx, ry] = P[list[0].id];
      if (!open) {
        const q = SK_R0 + 10, qx = Math.cos(a) * q, qy = Math.sin(a) * q;
        out.push(`<g class="sk-hidden"><line x1="${Math.cos(a) * 240}" y1="${Math.sin(a) * 240}" x2="${qx}" y2="${qy}"/><circle cx="${qx}" cy="${qy}" r="26"/><text x="${qx}" y="${qy + 9}">?</text>
          <text x="${Math.cos(a) * (q + 50)}" y="${Math.sin(a) * (q + 50) + 5}" class="sub">${theme === 'forest' ? '기본 기술을 다 배우면' : '새 구역을 열면'}</text></g>`);
        continue;
      }
      const g = [];
      g.push(`<line x1="${Math.cos(a) * 240}" y1="${Math.sin(a) * 240}" x2="${rx}" y2="${ry}" class="sk-edge ${sk.has(list[0].id) ? 'on' : 'next'}" style="--c:${col}"/>`);
      for (const s of list) for (const f of s.from) {
        const [x1, y1] = P[f], [x2, y2] = P[s.id];
        const cls = sk.has(f) && sk.has(s.id) ? 'on' : sk.has(f) ? 'next' : '';
        g.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="sk-edge ${cls}" style="--c:${col}"/>`);
      }
      for (const s of list) nodes.push(this.nodeHtml(s, col));
      const lr = SK_R0 + 11 * SK_DR + 52, c = Math.cos(a), sn = Math.sin(a), have = list.filter(s => sk.has(s.id)).length;
      const anchor = c > 0.3 ? 'start' : c < -0.3 ? 'end' : 'middle', lx = c * lr, ly = sn * lr + (sn < -0.3 ? -14 : sn > 0.3 ? 22 : 4);
      g.push(`<g class="sk-label" data-action="pickBranch" data-theme="${theme}" style="text-anchor:${anchor}"><text x="${lx}" y="${ly}">${THEMES[theme].name}</text>
        <text x="${lx}" y="${ly + 22}" class="sub">${have}/${list.length}</text></g>`);
      out.push(`<g class="sk-branch">${g.join('')}</g>`);
    }
    const center = `<g class="sk-center"><circle r="70"/><text y="-10" class="t">기술</text><text y="22" class="p">◆ ${sk.points}</text></g>`;
    return out.join('') + `<g class="sk-nodes">${nodes.join('')}</g>` + center;
  }

  sideHtml() {
    const sk = this.skills, s = SKILL_BY_ID[this.selected] || SKILLS[0], st = this.state(s), branch = s.branch;
    const col = branch === 'core' ? '#D6B25E' : THEME_BADGE[branch];
    const bname = branch === 'core' ? '기본' : THEMES[branch].name;
    const kind = { minor: '일반', key: '핵심', cap: '가지 끝', core: '기본 기술' }[s.kind];
    const lines = [
      ...(s.unlock ? [`<li><span class="scope u">기능 해금</span>${escapeHtml(skillLines(s)[0].replace('해금: ', ''))}</li>`] : []),
      ...s.effects.map(e => `<li><span class="scope ${e.scope === 'global' ? 'g' : 't'}">${e.scope === 'global' ? '전체' : `${THEMES[e.scope].name} 전용`}</span>${escapeHtml(effectText(e))}</li>`),
    ].join('');
    const msg = { learned: '배운 기술이에요', ready: '', poor: `기술 포인트가 ${s.cost - sk.points} 모자라요`, locked: '선으로 이어진 앞 칸을 하나 먼저 배워야 해요', closed: sk.check(s.id) }[st];
    const b = sk.breakdown();
    const coreHave = CORE_IDS.filter(id => sk.has(id)).length;
    const opened = SKILL_BRANCH_ORDER.filter(t => sk.branchOpen(t)), hidden = SKILL_BRANCH_ORDER.length - opened.length;
    const branches = `<button class="sk-br ${branch === 'core' ? 'on' : ''}" data-action="pickBranch" data-theme="core"><span>기본</span><em>${coreHave}/${CORE_IDS.length}</em></button>`
      + opened.map(t => {
        const n = SKILLS.filter(x => x.branch === t && sk.has(x.id)).length;
        return `<button class="sk-br ${t === branch ? 'on' : ''}" data-action="pickBranch" data-theme="${t}">${this.themeIcons[t] ? `<img src="${this.themeIcons[t]}" alt="">` : ''}<span>${THEMES[t].name}</span><em>${n}/31</em></button>`;
      }).join('') + (hidden ? `<div class="sk-br closed"><span>？ 숨은 가지 ${hidden}개</span></div>` : '');
    return `<div class="sk-detail" style="--c:${col}">
        <div class="sk-dh">${branch !== 'core' && this.themeIcons[branch] ? `<img src="${this.themeIcons[branch]}" alt="">` : '<span class="sk-coreico">★</span>'}<div><small>${bname} · ${kind}</small><b>${escapeHtml(s.name)}</b></div><span class="sk-dcost">◆${s.cost}</span></div>
        <ul class="sk-fx">${lines}</ul>
        ${st === 'learned' ? `<p class="sk-msg ok">✓ ${msg}</p>` : `<button class="btn primary sk-learn" data-action="learn" data-ui="skill:learn" data-id="${s.id}" ${st === 'ready' ? '' : 'disabled'}>배우기 · ◆${s.cost}</button>${msg ? `<p class="sk-msg">${escapeHtml(msg)}</p>` : ''}`}
      </div>
      <div class="sk-brs">${branches}</div>
      <p class="sk-foot">포인트: 영토 해금 +${SKILL_POINTS.perTerritory} · 새 테마 구역 첫 땅 +${SKILL_POINTS.perNewTheme} 더 · 목표 달성 +${SKILL_POINTS.perGoal}
        <span>지금까지 ${sk.earned()} (영토 ${b.land} · 새 구역 ${b.themes} · 목표 ${b.goals}) · 사용 ${sk.spent()}</span>가운데 기본 기술을 모두 배우면 숲 가지가, 새 구역 땅을 사면 그 지형의 가지가 열려요. 배운 기술은 되돌릴 수 없어요.</p>`;
  }

  render() {
    this.pointsEl.innerHTML = `남은 포인트 <b>${this.skills.points}</b>`;
    this.g.set(this.svgHtml());
    this.side.set(this.sideHtml());
  }
}
