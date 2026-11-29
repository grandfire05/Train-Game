// 선택 정보. 선택 대상 종류별 뷰를 전략 맵으로 둔다 — 새 대상은 뷰 함수만 추가 (OCP).
// 화면 배치는 오른쪽 정보 창(InfoDock)이 정하고, 이 클래스는 내용과 동작만 책임진다.
import { delegate, icon } from './dom.js';
import { CARGO, BUILDINGS, DEPOT_MODES, TRAIN_LOOK, RULES, ERAS } from '../core/config.js';
import { formatGold, escapeHtml } from '../core/util.js';
import { projectRewards } from '../core/projects.js';
import { UNLOCKED, MODS } from '../core/skills.js';

const sw = k => `<i class="sw" style="background:${CARGO[k].color}"></i>`;
const bar = (frac, cls = '') => `<div class="bar ${cls}"><i style="width:${Math.round(Math.max(0, Math.min(1, frac)) * 100)}%"></i></div>`;
const row = (label, value) => `<div class="row"><span>${label}</span><b>${value}</b></div>`;
const chip = (text, tone = '') => `<span class="chip ${tone}">${text}</span>`;
const loco = () => `<span class="loco-ico">${icon('train')}</span>`;

const UPGRADE_LOCKED = () => `<button class="btn primary" disabled>${icon('lock')} 업그레이드<small>연구 「정비 공장」을 마치면 열려요</small></button>`;
function upgradeBlock(b, gold, g) {
  if (g && !g.skills.unlocked('upgrade')) return UPGRADE_LOCKED();
  const cost = b.upgradeCost();
  return `<button class="btn primary" data-action="upgrade" ${gold < cost ? 'disabled' : ''}>
    업그레이드 · ${formatGold(cost)}G
    <small>속도 ${b.rate().toFixed(2)} → ${b.rate(b.level + 1).toFixed(2)}/초 · 보관 ${b.capacity()} → ${b.capacity(b.level + 1)}</small></button>`;
}

// 납품 프로젝트 카드 (마을 정보 창 · 수첩 공용)
export function projectBlock(c, { compact = false } = {}) {
  const p = c.project, pct = Math.round(c.projectProgress() * 100);
  const items = Object.entries(p.need).map(([k, n]) => {
    const got = Math.min(n, c.delivered[k] || 0), done = got >= n;
    return `<div class="pj-item ${done ? 'done' : ''}">${sw(k)}<span>${CARGO[k].name}</span><b>${got}/${n}</b>${bar(got / n, done ? 'ok' : '')}</div>`;
  }).join('');
  return `<div class="block pj-card"><div class="pj-head"><span class="pj-step">${p.n + 1}단계</span><b>${icon('box')} ${escapeHtml(p.name)}</b><em>${pct}%</em></div>
    ${bar(pct / 100, 'pj-total')}${items}
    ${compact ? '' : `<p class="pj-reward">완성 보상: ${projectRewards(c.theme, p.n).join(' · ')}</p>
    <p class="note">이 마을에 판 화물은 골드도 받고, 필요한 만큼 납품으로도 쌓여요.</p>`}</div>`;
}

// v6.1 비율: 이 공장을 쉬지 않고 돌리려면 재료가 분당 몇 개, 기본 건물 몇 개가 필요한지
const perMinTxt = v => (v < 10 ? v.toFixed(1) : Math.round(v));
function ratioBlock(b) {
  const crafts = b.rate() * 60;
  const lines = Object.entries(b.inputs).map(([k, n]) => {
    const need = crafts * n;
    const src = Object.values(BUILDINGS).find(d => d.output === k);
    const many = src ? need / (src.rate * 60) : 0;
    return `<div class="ratio-row">${sw(k)}<span>${CARGO[k].name}</span><b>분당 ${perMinTxt(need)}</b>${src ? `<em>${src.name} ≈ ${many < 1 ? many.toFixed(1) : many.toFixed(1).replace(/\.0$/, '')}개</em>` : ''}</div>`;
  }).join('');
  return `<div class="block"><h5>100% 돌리려면</h5>${lines}<p class="note">기본(Lv1) 건물 기준. 업그레이드·연구로 줄어요.</p></div>`;
}

// v6.5 항구: 항로(목적지 항구) + 실을 화물 + 배 상태
function laneBlock(b, g) {
  const others = g.shipping.ports().filter(p => p !== b && g.world.continentOf(p.anchor.territory) !== g.world.continentOf(b.anchor.territory));
  const cname = p => ERAS[g.world.continentOf(p.anchor.territory) - 1].continent;
  const to = b.lane && b.lane.to;
  const dests = others.length ? `<div class="lane-list"><button class="chipbtn ${!to ? 'on' : ''}" data-action="lane" data-to="">항로 없음</button>${others.map(p => `<button class="chipbtn ${to === p.key ? 'on' : ''}" data-action="lane" data-to="${p.key}">${icon('pin')} ${cname(p)} 항구</button>`).join('')}</div>`
    : '<p class="note">다른 대륙에 항구를 지으면 항로를 정할 수 있어요.</p>';
  const ks = Object.keys(CARGO).filter(k => b.stored(k) || (b.lane && b.lane.c && b.lane.c.includes(k)));
  const cargo = to ? `<div class="lane-list"><button class="chipbtn ${!b.lane.c ? 'on' : ''}" data-action="laneCargo" data-k="*">모든 화물</button>${ks.map(k => `<button class="chipbtn ${b.lane.c && b.lane.c.includes(k) ? 'on' : ''}" data-action="laneCargo" data-k="${k}">${sw(k)}${CARGO[k].name}</button>`).join('')}</div>` : '';
  const s = b.ship, phase = { load: '싣는 중', go: '가는 중', unload: '내리는 중 (도착 항구 자리 대기)', back: '돌아오는 중' };
  const status = to && s ? `<p class="note">${icon('anchor')} 배: ${phase[s.phase]}${s.dur && (s.phase === 'go' || s.phase === 'back') ? ` · ${Math.max(0, Math.ceil(s.dur - s.t))}초` : ''} · 한 번에 ${RULES.shipCap + MODS.shipCap}개</p>` : '';
  return `<div class="block"><h5>${icon('anchor')} 항로</h5>${dests}${to ? `<h5 style="margin-top:8px">실을 화물</h5>${cargo}` : ''}${status}
    <p class="note">이 항구에 쌓인 화물을 배가 목적지 항구로 날라요. 열차 운행 설정에서 이 항구에 「넣기」, 도착 항구에서 「꺼내기」.</p></div>`;
}

// v6.6 대체 레시피 고르기 (연구로 열림) · 부산물 재고
function recipeBlock(b) {
  const alts = b.def.alts || [];
  if (!alts.length) return '';
  const opts = [{ name: '기본', inputs: b.def.inputs, output: b.def.output }, ...alts].map((r, i) => {
    const lock = r.unlock && !UNLOCKED.has(r.unlock);
    const txt = Object.entries(r.inputs).map(([k, n]) => `${CARGO[k].name}${n}`).join('+') + ` → ${CARGO[r.output].name}`;
    return `<button class="chipbtn ${b.ri === i ? 'on' : ''}" data-action="recipe" data-ri="${i}" ${lock ? 'disabled title="연구가 필요해요"' : ''}>${lock ? icon('lock') + ' ' : ''}${escapeHtml(r.name)} <small>${txt}</small></button>`;
  }).join('');
  return `<div class="block"><h5>레시피</h5><div class="lane-list">${opts}</div><p class="note">바꾸면 들어 있던 재료는 사라져요.</p></div>`;
}
function extraBlock(b) {
  const ks = Object.keys(b.byproduct);
  if (!ks.length) return '';
  return `<div class="block"><h5>부산물</h5>${ks.map(k => `<div class="mini">${sw(k)}${CARGO[k].name}<span>${Math.floor(b.extra[k] || 0)} / ${b.byproductCapacity()}</span>${bar((b.extra[k] || 0) / b.byproductCapacity(), 'thin')}</div>`).join('')}
    <p class="note">부산물이 가득 차면 공장이 멈춰요. 열차로 실어 가서 쓰거나 팔아요.</p></div>`;
}

const FX_NAME = { fleet: ['화물칸 한도', v => `+${v * 4}`], produceRate: ['생산·가공', v => `+${Math.round(v * 100)}%`], craftRate: ['제작', v => `+${Math.round(v * 100)}%`], sellPrice: ['판매가', v => `+${Math.round(v * 100)}%`], dwellCut: ['정차', v => `−${Math.round(v * 100)}%`], shipCap: ['배', v => `+${v}`], fleetPct: ['', v => `+${Math.round(v * 100)}%`] };
const fxText = fx => Object.entries(fx).map(([k, v]) => `${FX_NAME[k][0]} ${FX_NAME[k][1](v)}`.trim()).join(' · ');
const VIEWS = {
  // v7.9 대형 시설: 지금 효과 · 다음 레벨 효과 · 레벨 올리기
  facility(b, g) {
    const cost = b.upgradeCost();
    return {
      title: b.name, sub: `대형 시설 · 레벨 ${b.tier} / ${b.maxTier}`,
      body: `<div class="block"><p class="note">${escapeHtml(b.def.summary)}</p>${row('지금 효과', fxText(b.fxAt()))}${b.atMax ? '' : row(`레벨 ${b.tier + 1}`, fxText(b.fxAt(b.tier + 1)))}</div>
        <div class="block actions">${b.atMax ? '<p class="note">최고 레벨이에요</p>' : `<button class="btn primary" data-action="upgrade" ${g.wallet.gold < cost ? 'disabled' : ''}>레벨 올리기 · ${formatGold(cost)}G<small>${escapeHtml(b.def.effect)} 하나 더</small></button>`}
          <button class="btn danger" data-action="demolish">철거 · +${formatGold(b.refund)}G <small>쌓은 레벨은 사라져요</small></button></div>`,
    };
  },
  city(c, g) {
    const routes = g.routes.connectedRoutes.filter(r => r.hub === c || (r.spec.otherHubs || []).includes(c)).length;
    const row3 = k => {
      const sat = c.saturationOf(k), fav = c.demand(k) > 1;
      return `<tr class="${fav ? 'fav' : ''}"><td>${sw(k)}${CARGO[k].name}${fav ? ` <em>${icon('star')}×${c.demand(k)}</em>` : ''}</td>
        <td class="num">${c.price(k).toFixed(1)}G</td><td>${bar(sat, sat < 0.6 ? 'low' : '')}</td></tr>`;
    };
    // v6.0 선호(★) 화물만 먼저, 나머지는 접어 둠
    const keys = Object.keys(CARGO), favs = keys.filter(k => c.demand(k) > 1), rest = keys.filter(k => c.demand(k) <= 1);
    const head = '<thead><tr><th>화물</th><th class="num">가격</th><th>시세</th></tr></thead>';
    const rows = `<table class="tbl">${head}<tbody>${favs.map(row3).join('')}</tbody></table>
      <details class="more"><summary>다른 화물 ${rest.length}종 가격</summary><table class="tbl"><tbody>${rest.map(row3).join('')}</tbody></table></details>`;
    return {
      title: c.name, sub: `마을 · Lv ${c.cityLevel + 1}`,
      body: `${projectBlock(c)}
        <div class="block"><h5>${icon('star')} 비싸게 사는 화물</h5>${rows}
        <p class="note">선호 화물은 비싸게 팔려요. 몰아 팔면 시세가 내려가고 서서히 회복돼요.</p></div>
        <div class="block">${row('연결된 노선', routes + '개')}<p class="note">선로가 마을에 닿으면 열차가 들어와 실은 화물을 모두 팔고 다시 나가요. 보관은 저장소에서 해요.</p></div>`,
    };
  },

  producer(b, g) {
    const def = b.def;
    return {
      title: b.name, sub: `생산 · Lv ${b.level + 1}`,
      body: `<div class="block">${b.connected ? chip('선로 연결됨', 'good') : chip('선로 연결 필요', 'bad')}
          ${b.connected ? '' : '<p class="note">바로 옆으로 직선 선로가 지나가야 열차가 자원을 실어요.</p>'}</div>
        <div class="block"><h5>${sw(def.output)}${CARGO[def.output].name} 재고</h5>${bar(b.stock / b.capacity())}
          ${row('재고', `${Math.floor(b.stock)} / ${b.capacity()}`)}${row('최대 생산', `분당 ${perMinTxt(b.rate() * 60)}개`)}</div>
        <div class="block actions">${upgradeBlock(b, g.wallet.gold, g)}<button class="btn danger" data-action="demolish">철거 · +${b.refund}G</button></div>`,
    };
  },

  processor(b, g) {
    const def = b.def;
    const status = b.working ? chip('가동 중', 'good') : b.extraFull() ? chip('부산물 가득', 'bad') : b.output >= b.capacity() ? chip('완성품 가득', 'warn') : chip('재료 대기', 'warn');
    const inputs = Object.entries(b.inputs).map(([k, n]) => `<div class="mini">${sw(k)}${CARGO[k].name} ×${n}<span>${Math.floor(b.has(k))} / ${b.inputCapacity()}</span>${bar(b.has(k) / b.inputCapacity(), 'thin')}</div>`).join('');
    return {
      title: b.name, sub: `가공 · Lv ${b.level + 1}`,
      body: `<div class="block">${status}<p class="recipe-line">${Object.entries(b.inputs).map(([k, n]) => sw(k) + CARGO[k].name + '×' + n).join(' + ')} → ${sw(b.product)}${CARGO[b.product].name}${Object.keys(b.byproduct).map(k => ' + ' + sw(k) + CARGO[k].name).join('')}</p></div>
        ${recipeBlock(b)}
        <div class="block"><h5>재료</h5>${inputs}</div>${extraBlock(b)}
        ${ratioBlock(b)}
        <div class="block"><h5>${sw(b.product)}완성품</h5>${bar(b.output / b.capacity())}${row('보관', `${Math.floor(b.output)} / ${b.capacity()}`)}${row('최대 생산', `분당 ${perMinTxt(b.rate() * 60)}개`)}</div>
        <div class="block actions">${upgradeBlock(b, g.wallet.gold, g)}<button class="btn danger" data-action="demolish">철거 · +${b.refund}G</button></div>`,
    };
  },

  depot(b, g) {
    const routes = g.routes.connectedRoutes.filter(r => r.depots().includes(b));
    const items = Object.keys(CARGO).filter(k => b.stored(k)).map(k => `<div class="mini">${sw(k)}${CARGO[k].name}<span>${b.stored(k)}</span>${bar(b.stored(k) / b.capacity(), 'thin')}</div>`).join('')
      || '<p class="note">비어 있어요. 노선 정보에서 화물별로 넣기/꺼내기를 정해요.</p>';
    const cost = b.upgradeCost();
    return {
      title: b.name, sub: `거점 · Lv ${b.level + 1}`,
      body: `<div class="block">${g.world.linkedInto(b.tiles) ? chip(`노선 ${routes.length}개 연결`, 'good') : chip('선로 연결 필요', 'bad')}
          ${g.world.linkedInto(b.tiles) ? '' : '<p class="note">저장소 칸에 맞닿게 선로를 그리면 그 선로가 노선이 돼요. 저장소에서 출발하는 노선도 만들 수 있어요.</p>'}</div>
        <div class="block"><h5>보관 ${b.total} / ${b.capacity()}</h5>${bar(b.total / b.capacity())}${items}</div>
        ${b.def.port ? laneBlock(b, g) : ''}
        <div class="block actions">${g.skills.unlocked('upgrade') ? `<button class="btn primary" data-action="upgrade" ${g.wallet.gold < cost ? 'disabled' : ''}>업그레이드 · ${formatGold(cost)}G
          <small>용량 ${b.capacity()} → ${b.capacity(b.level + 1)}</small></button>` : UPGRADE_LOCKED()}
          <button class="btn danger" data-action="demolish">철거 · +${b.refund}G <small>보관 중인 화물은 사라져요</small></button></div>`,
    };
  },

  route(r, g) {
    const svc = g.services.train;
    const stops = r.stops(g.world).map(b => `<span class="stop ${b.kind}">${escapeHtml(b.name)}</span>`).join('<i class="arrow">→</i>');
    // 정보 전용: 열차마다 화물칸 수·적재. 바꾸기는 선로를 눌러 나오는 메뉴([열차] → 화물칸·운행 설정)에서
    const trains = r.trains.length ? r.trains.map((t, i) => `<div class="train-row ro">${loco()}<span class="tn"><b>열차 ${i + 1}</b><span class="tr-strip">${t.carCargo().map(k => `<i style="${k ? `background:${CARGO[k].color}` : ''}"></i>`).join('')}</span><small>${t.wagons}칸${t.orders.changed ? ` · 설정 ${t.orders.changed}곳` : ''}${t.stopped ? ' · 정차 중' : ''}</small></span><em>${t.load}/${t.capacity}</em></div>`).join('')
      : '<p class="note">아직 다니는 열차가 없어요.</p>';
    const depots = r.depots().map(d => {
      const ms = [...new Set(r.trains.map(t => t.orders.mode(d)))], m = ms.length === 1 ? ms[0] : (ms.length ? 'mixed' : 'store');
      return `<div class="depot-row"><span class="tn"><b>${escapeHtml(d.name)}</b><small>${d.total}/${d.capacity()}${d === r.hub ? ' · 출발지' : ''}</small></span><span class="chip mode-${m}">${DEPOT_MODES[m] || '열차마다 다름'}</span></div>`;
    }).join('');
    const dirInfo = r.canFlip ? `<p class="note">갈림길이 있는 노선이에요. 선로 메뉴에서 도는 방향을 바꿀 수 있어요.</p>` : '';
    const how = `<button class="btn primary" data-action="trains">${icon('train')} 열차 · 운행 설정</button>`;
    return {
      title: `${r.kindLabel} 노선`, sub: `${r.hub.name} 출발${(r.spec.otherHubs || []).length ? ' · ' + r.spec.otherHubs.map(c => c.name).join(', ') + ' 경유' : ''}`,
      body: `<div class="block"><div class="stops">${stops}</div>${r.trip.uncovered ? '<p class="note warn">일부 갈래는 열차가 지나가지 않아요. 선로 모양을 단순하게 바꿔 보세요.</p>' : ''}</div>
        <div class="block grid3">
          <div><span>분당 수익</span><b>${formatGold(g.income.perMinute(r.id, r.createdAt))}G</b></div>
          <div><span>1회 운행</span><b>${r.lapTime(1.3).toFixed(0)}~${r.lapTime(0.8).toFixed(0)}초</b></div>
          <div><span>선로</span><b>${r.trackLength}칸</b></div></div>
        <div class="block"><h5>열차 ${r.trains.length}대 · 화물칸 ${r.wagons}/${r.maxWagons}칸</h5>${trains}</div>
        ${depots ? `<div class="block"><h5>저장소</h5>${depots}<p class="note">넣기: 실은 화물을 내려둠 · 꺼내기: 실을 수 있는 화물을 가져감 · 통과: 그냥 지나감</p></div>` : ''}
        <div class="block">${dirInfo}${how}</div>`,
    };
  },
};

export class Inspector {
  constructor(root, { game, commands, view, onTrains }) {
    this.game = game; this.view = view;
    const sel = () => view.selection && view.selection.ref;
    delegate(root, {
      close: () => view.select(null),
      trains: () => onTrains && onTrains(sel()),
      upgrade: () => commands.upgrade(sel()),
      recipe: d => commands.setRecipe(sel(), +d.ri),
      lane: d => commands.setLane(sel(), d.to ? { to: d.to, c: sel().lane && sel().lane.to === d.to ? sel().lane.c : null } : null),
      laneCargo: d => { const b = sel(); if (!b.lane) return; const set = new Set(b.lane.c || []); if (d.k === '*') set.clear(); else set.has(d.k) ? set.delete(d.k) : set.add(d.k); commands.setLane(b, { to: b.lane.to, c: set.size ? [...set] : null }); },
      demolish: () => commands.demolish(sel()),
    });
  }

  viewKey(sel) { return sel.kind === 'building' ? sel.ref.kind : sel.kind; }

  content() {
    const sel = this.view.selection;
    if (!sel || (sel.kind === 'route' && !sel.ref.connected)) return '';
    const v = VIEWS[this.viewKey(sel)](sel.ref, this.game);
    // 밤 공장 점검에서 걸린 건물이면 맨 위에 알려 준다
    const issue = sel.kind === 'building' && this.game.audit && this.game.audit.flags.get(sel.ref);
    const audit = issue ? `<div class="block audit-note"><b>${icon('wrench')} 점검: ${escapeHtml(issue.tag)}</b><p>${escapeHtml(issue.text)}</p><small>${escapeHtml(issue.hint)}</small></div>` : '';
    return `<div class="insp-head"><div><h3>${escapeHtml(v.title)}</h3><p>${escapeHtml(v.sub)}</p></div></div>${audit}${v.body}`;
  }
}
