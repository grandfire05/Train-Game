// 연구 트리 (v5.6): 가운데 「본사」에서 분야 4개가 가지처럼 뻗는 방사형 트리.
// - 바로 앞 연구를 마친 칸만 이름·설명이 보이고, 그 너머는 「?」 (모양과 선은 처음부터 보임)
// - 칸을 누르면 오른쪽에 설명과 [연구하기]
import { $, Patch, delegate, icon, ICONS } from './dom.js';
import { SKILLS, SKILL_BY_ID, RESEARCH_GROUPS, prereqs } from '../core/skills.js';
import { escapeHtml } from '../core/util.js';
import { ERAS } from '../core/config.js';
import { researchLayout, researchSig } from './researchLayout.js';
import { RESEARCH_POS, RESEARCH_SIG } from './researchPos.js';

const GROUP_COLOR = { transport: '#B8402E', production: '#C8963E', pioneer: '#5E8A5A', craft: '#4E6E8E', steel: '#7A8A96', chem: '#5E9A8A', elec: '#C8A43E', mach: '#8A6E5A', cont: '#A85E8E' };
const NODE_ICON = {
  'k.zinc': 'factory', 'k.galv': 'sparkle', 'k.container': 'container', 'k.boxing': 'fast', 'k.terminal': 'warehouse', 'k.alucontainer': 'container', 'k.appliance': 'bolt', 'k.crane': 'crane', 'k.portcrane': 'anchor', 'k.tin': 'factory', 'k.tincan': 'box', 'k.solder': 'bolt', 'm.nickel': 'factory', 'm.bearing': 'bearing', 'm.motor': 'gear', 'm.tool': 'wrench', 'm.bigwagon': 'wagon', 'm.engine': 'engine', 'm.tractor': 'tractor', 'm.diesel': 'train', 'm.alu': 'box', 'm.hall': 'bolt', 'm.almotor': 'gear', 'm.alengine': 'engine', 'e.copper': 'factory', 'e.electro': 'bolt', 'e.wire': 'plug', 'e.enamel': 'plug', 'e.gen': 'bolt', 'e.alloygen': 'gear', 'e.electrify': 'fast', 'e.insul': 'plug', 'e.bulb': 'bulb', 'e.telegraph': 'pole', 'h.crack': 'drop', 'h.asphalt': 'road', 'h.naphtha': 'flask', 'h.catalytic': 'sparkle', 'h.rubber': 'drop', 'h.tire': 'tire', 'h.synrubber': 'flask', 'h.fert': 'leaf', 'h.thomas': 'leaf', 't.bigcar': 'box', 't.long': 'wagon', 't.express': 'fast', 'p.upgrade': 'wrench', 'p.depot': 'warehouse', 'p.shift': 'clock',
  's.alloy': 'gear', 's.coke': 'factory', 's.converter': 'fast', 's.slag': 'box', 's.rail': 'track',
  'x.company': 'office', 'x.dense': 'tree', 'x.rock': 'mountain', 'x.dune': 'dune', 'x.water': 'bridge', 'x.tar': 'log', 'x.lava': 'volcano',
};
const RING = 120, R_NODE = 30;

// 트리 배치: 분야마다 잎 수에 비례한 각도 몫, 잎은 고르게, 부모는 자식 각도의 가운데. 반지름 = 깊이
// v7.7 배치: researchLayout.js (선이 서로 가로지르지 않게 탐색). 빌드 때 미리 계산한 위치(researchPos.js)를 쓰고,
// 연구 구성이 바뀌어 서명이 다르면 그 자리에서 계산한다.
function layout() {
  if (RESEARCH_SIG === researchSig(SKILLS, prereqs)) return Object.fromEntries(Object.entries(RESEARCH_POS).map(([k, [x, y]]) => [k, { x, y }]));
  return researchLayout(SKILLS, prereqs);
}

export class SkillTreeModal {
  constructor(root, { skills, onLearn, eraGate = () => null, onEra = () => {}, lockTo = () => null, onBlocked = () => {} }) {
    Object.assign(this, { root, skills, eraGate, lockTo, onBlocked });
    this.pos = layout();
    this.sel = null;
    root.innerHTML = `<div class="modal-card rs-card rt-card"><header><h3>${icon('flask')} 연구</h3><span class="sk-points" id="sk-points"></span>
      <button class="icon-btn" data-action="close" title="닫기 (Esc)">${icon('close')}</button></header>
      <div class="rt-body"><div class="rt-map-wrap"><div class="rt-map" id="rt-map"></div><span class="rt-map-hint">끌어서 이동 · 휠로 확대</span></div><aside class="rt-side"><div class="rt-detail" id="rt-side"></div>
        <div class="rt-foot"><ul class="rt-legend"><li><i class="ready"></i>할 수 있음</li><li><i class="done"></i>완료</li><li><i class="locked"></i>조건 부족</li><li><i class="hidden">?</i>숨김</li><li><b class="ln and"></b>둘 다 필요</li><li><b class="ln any"></b>하나만 있으면</li></ul>
        <p class="rs-help">포인트는 마을 <b>납품 프로젝트</b>를 완성할 때마다 1점. 바로 앞 연구를 마쳐야 다음 칸이 보여요. 되돌릴 수 없어요.</p></div></aside></div></div>`;
    this.map = new Patch($('#rt-map', root)); this.mapEl = $('#rt-map', root); this.wireMap();
    this.side = new Patch($('#rt-side', root));
    this.pointsEl = $('#sk-points', root);
    delegate(root, {
      close: () => this.toggle(false),
      pick: d => { this.sel = d.id; this.render(); },
      learn: d => { onLearn(d.id); this.render(); },
      era: () => { onEra(); this.render(); },
    });
    root.addEventListener('pointerdown', e => { if (e.target === root) this.toggle(false); });
  }

  get open() { return !this.root.hidden; }
  toggle(force) { this.root.hidden = force === undefined ? !this.root.hidden : !force; if (this.open) { this.cam = null; this.render(); } }

  // v7.4 연구 지도: 끌어서 이동 · 휠로 확대/축소. 열 때는 본사(가운데)를 중심으로, 글자가 읽히는 크기로
  viewBox() {
    const b = this.base; if (!b) return '0 0 1 1';
    const c = this.cam || { x: 0, y: 0, z: 1 };
    const w = b.w / c.z, h = b.h / c.z;
    return `${(c.x - w / 2).toFixed(1)} ${(c.y - h / 2).toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`;
  }
  pxPerUnit() { const el = this.mapEl, b = this.base, z = this.cam.z; return Math.min(el.clientWidth / (b.w / z), el.clientHeight / (b.h / z)); }
  fitCam() {
    const el = this.mapEl, b = this.base; if (!el.clientWidth || !b) return;
    const fit = Math.min(el.clientWidth / b.w, el.clientHeight / b.h);
    this.cam = { x: 0, y: 0, z: Math.max(1, Math.min(2.4, 0.95 / fit)) };
  }
  applyCam() { const svg = this.mapEl.querySelector('svg'); if (svg) svg.setAttribute('viewBox', this.viewBox()); }
  wireMap() {
    const el = this.mapEl; let st = null;
    el.addEventListener('pointerdown', e => { if (e.button !== 0 || !this.cam) return; st = { x: e.clientX, y: e.clientY, cx: this.cam.x, cy: this.cam.y, moved: false }; });
    addEventListener('pointermove', e => {
      if (!st) return;
      const dx = e.clientX - st.x, dy = e.clientY - st.y;
      if (!st.moved && Math.hypot(dx, dy) < 4) return;
      st.moved = true; el.classList.add('drag');
      const k = this.pxPerUnit(); this.cam.x = st.cx - dx / k; this.cam.y = st.cy - dy / k; this.applyCam();
    });
    addEventListener('pointerup', () => { if (st) { st = null; el.classList.remove('drag'); } });
    el.addEventListener('wheel', e => {
      if (!this.cam) return; e.preventDefault();
      const r = el.getBoundingClientRect(), k = this.pxPerUnit();
      const ux = this.cam.x + (e.clientX - r.left - r.width / 2) / k, uy = this.cam.y + (e.clientY - r.top - r.height / 2) / k;
      const z = Math.max(0.8, Math.min(3, this.cam.z * (e.deltaY < 0 ? 1.15 : 1 / 1.15)));
      const f = this.cam.z / z; this.cam = { x: ux - (ux - this.cam.x) * f, y: uy - (uy - this.cam.y) * f, z }; this.applyCam();
    }, { passive: false });
  }
  flash(id) { this.justId = id; this.justAt = performance.now(); this.sel = id; this.render(); }

  state(s) {
    const sk = this.skills;
    if (sk.has(s.id)) return 'done';
    if (!sk.visible(s.id)) return 'hidden';
    return sk.check(s.id) ? 'locked' : 'ready';
  }

  svg() {
    const P = this.pos, ext = RING * 3 + 48;
    const edges = SKILLS.flatMap(s => {
      const p = P[s.id], ps = prereqs(s), list = ps.length ? ps : [null];
      return list.map(parent => {
        const q = parent ? P[parent] : { x: 0, y: 0 };
        const lit = parent ? this.skills.has(parent) && this.skills.has(s.id) : this.skills.has(s.id);
        const any = parent && (s.any || []).includes(parent);
        return `<line x1="${q.x.toFixed(1)}" y1="${q.y.toFixed(1)}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}" class="rt-edge ${lit ? 'lit' : ''} ${any ? 'any' : ''} ${ps.length > 1 && !any ? 'and' : ''}" style="--c:${GROUP_COLOR[s.group]}"/>`;
      });
    }).join('');
    const nodes = SKILLS.map(s => {
      const p = P[s.id], st = this.state(s), c = GROUP_COLOR[s.group], just = this.justId === s.id && performance.now() - this.justAt < 1400;
      const g = RESEARCH_GROUPS.find(x => x.id === s.group);
      const ico = st === 'hidden' ? '<text class="rt-q" dy="1">?</text>' : `<g class="rt-ico-g" transform="translate(-13,-13) scale(1.083)">${ICONS[NODE_ICON[s.id] || g.icon]}</g>`;
      const label = st === 'hidden' ? '' : `<text class="rt-label" y="${R_NODE + 15}">${escapeHtml(s.name)}</text>`;
      return `<g class="rt-node ${st} ${this.sel === s.id ? 'sel' : ''} ${just ? 'just' : ''}" transform="translate(${p.x.toFixed(1)},${p.y.toFixed(1)})" data-action="pick" data-id="${s.id}" data-ui="skill:${s.id}" style="--c:${c}">
        <circle r="${R_NODE}"/>${ico}${label}</g>`;
    }).join('');
    const gate = this.eraGate();
    const hub = `<g class="rt-hub ${gate && gate.ready ? 'ready' : ''} ${this.sel === 'era' ? 'sel' : ''}" data-action="pick" data-id="era"><circle r="40"/><g class="rt-ico-g hub" transform="translate(-13,-24) scale(1.083)">${ICONS.hub}</g><text class="rt-hub-t" y="20">본사</text></g>`;
    // 실제 칸이 차지하는 범위만큼만 보여 준다 (빈 공간 없이 크게)
    const pts = SKILLS.map(x => P[x.id]).filter(Boolean).concat([{ x: 0, y: 0 }]);
    const x0 = Math.min(...pts.map(p => p.x)) - 70, x1 = Math.max(...pts.map(p => p.x)) + 70, y0 = Math.min(...pts.map(p => p.y)) - 50, y1 = Math.max(...pts.map(p => p.y)) + 60;
    this.base = { x0, y0, w: x1 - x0, h: y1 - y0 };
    return `<svg viewBox="${this.viewBox()}" preserveAspectRatio="xMidYMid meet" class="rt-svg">${edges}${hub}${nodes}</svg>`;
  }

  // 본사: 다음 시대 조건만 보여 주고, 다음 시대 이름·대륙은 넘어가는 순간 공개
  eraHtml() {
    const g = this.eraGate(), now = this.era();
    const head = `<span class="rt-tag" style="--c:#C8963E">${icon('hub')} 본사</span><h4>${escapeHtml(now.name)}</h4>`;
    if (!g) return `${head}<p>다음 시대는 아직 준비 중이에요.</p>`;
    const rows = g.list.map(x => `<li class="${x.ok ? 'ok' : ''}">${icon(x.ok ? 'check' : 'lock')} ${escapeHtml(x.text)}</li>`).join('');
    return `${head}<p>아래 조건을 모두 채우면 <b>새 시대</b>가 열리고 바다 건너 새 대륙이 생겨요. 지금 대륙의 공장은 그대로 돌아가요.</p><ul class="rt-gate">${rows}</ul>
      ${g.ready ? `<button class="btn primary rt-learn" data-action="era">새 시대 열기</button>` : '<p class="rs-why">조건을 모두 채우면 넘어갈 수 있어요</p>'}`;
  }
  era() { const n = this.skills.eras ? this.skills.eras.current : 1; return ERAS[n - 1] || ERAS[0]; }
  // 지금 시대까지 열린 분야만 (아직 안 열린 시대의 분야 이름은 숨김)
  openGroups() { const n = this.era().n; return RESEARCH_GROUPS.filter(g => !g.era || g.era <= n); }
  tag(s) {
    const g = RESEARCH_GROUPS.find(x => x.id === s.group);
    return g.era && g.era > this.era().n ? `<span class="rt-tag" style="--c:#5A4E44">? ? ?</span>` : `<span class="rt-tag" style="--c:${GROUP_COLOR[s.group]}">${icon(g.icon)} ${g.name}</span>`;
  }
  // 앞 칸 설명: 둘 다(req) · 하나만(any)
  needHtml(s) {
    const nm = id => this.skills.visible(id) || this.skills.has(id) ? `「${escapeHtml(SKILL_BY_ID[id].name)}」` : '「? ? ?」';
    const mark = id => this.skills.has(id) ? ' ✓' : '';
    const req = (s.req || []).map(id => nm(id) + mark(id)), any = (s.any || []).map(id => nm(id) + mark(id));
    const out = [];
    if (req.length > 1) out.push(`<p class="rt-need and">${icon('lock')} 모두 필요: ${req.join(' + ')}</p>`);
    if (any.length) out.push(`<p class="rt-need any">${icon('routes')} 하나만 있으면 돼요: ${any.join(' 또는 ')}</p>`);
    return out.join('');
  }

  sideHtml() {
    if (this.sel === 'era') return this.eraHtml();
    const s = this.sel && SKILL_BY_ID[this.sel];
    if (!s) {
      // 아무것도 안 골랐을 때: 지금 연구할 수 있는 것 목록 (누르면 그 칸으로)
      const ready = SKILLS.filter(x => this.state(x) === 'ready');
      const list = ready.length ? `<ul class="rt-ready">${ready.map(x => `<li data-action="pick" data-id="${x.id}"><i style="background:${GROUP_COLOR[x.group]}"></i>${escapeHtml(x.name)}<em>◆${x.cost}</em></li>`).join('')}</ul>` : '<p class="rs-why">마을 납품 프로젝트를 완성하면 포인트가 생겨요</p>';
      return `<h4>${ready.length ? '지금 연구할 수 있어요' : '연구 포인트를 모아요'}</h4>${list}<div class="rt-groups">${this.openGroups().map(g => `<span class="rt-tag" style="--c:${GROUP_COLOR[g.id]}">${icon(g.icon)} ${g.name}</span>`).join('')}</div>`;
    }
    const st = this.state(s);
    if (st === 'hidden' && !this.skills.regionReady(s)) {
      const why = s.era && s.era > this.era().n ? '새 시대가 열리면' : s.theme ? '새 지역을 개척하면' : '새 지형이 있는 지역을 개척하면';
      return `${this.tag(s)}<h4>? ? ?</h4><p>${why} 이름과 내용이 보여요.</p>`;
    }
    if (st === 'hidden') {
      const ps = s.req || [], any = s.any || [];
      const msg = ps.length > 1 ? '앞 연구를 모두 마치면' : any.length ? '앞 연구 중 하나를 마치면' : '앞 연구를 마치면';
      return `${this.tag(s)}<h4>? ? ?</h4><p>${msg} 이름과 내용이 보여요.</p>${this.needHtml(s)}`;
    }
    const why = st === 'done' || st === 'ready' ? '' : this.skills.check(s.id);
    const foot = st === 'done' ? `<p class="rs-done">${icon('check')} 연구 완료</p>`
      : st === 'ready' ? `<button class="btn primary rt-learn" data-action="learn" data-id="${s.id}" data-ui="skill:${s.id}">연구하기 · ◆${s.cost}</button>`
        : `<p class="rs-why">${escapeHtml(why)}</p>`;
    return `${this.tag(s)}<h4>${escapeHtml(s.name)}</h4><p class="rt-cost">비용 ◆${s.cost}</p><p>${escapeHtml(s.text)}</p>${this.needHtml(s)}${foot}`;
  }

  render() {
    if (!this.open) return;
    this.pointsEl.textContent = `남은 포인트 ◆${this.skills.points}`;
    this.map.set(this.svg()); if (!this.cam) { this.fitCam(); this.applyCam(); }
    this.side.set(this.sideHtml());
  }
}
