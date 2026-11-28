// 선택 정보. 선택 대상 종류별 뷰를 전략 맵으로 둔다 — 새 대상은 뷰 함수만 추가 (OCP).
// 화면 배치는 오른쪽 정보 창(InfoDock)이 정하고, 이 클래스는 내용과 동작만 책임진다.
import { delegate, icon } from './dom.js';
import { CARGO, CARGO_TIERS, DEPOT_MODES, TRAIN_TYPES, TRAIN_MENU, RULES } from '../core/config.js';
import { formatGold, escapeHtml } from '../core/util.js';

const sw = k => `<i class="sw" style="background:${CARGO[k].color}"></i>`;
const bar = (frac, cls = '') => `<div class="bar ${cls}"><i style="width:${Math.round(Math.max(0, Math.min(1, frac)) * 100)}%"></i></div>`;
const row = (label, value) => `<div class="row"><span>${label}</span><b>${value}</b></div>`;
const chip = (text, tone = '') => `<span class="chip ${tone}">${text}</span>`;
const loco = type => `<i class="loco" style="background:${TRAIN_TYPES[type].body};border-color:${TRAIN_TYPES[type].trim}"></i>`;
const tierChips = def => def.tiers.map(t => `<span class="tier tier-${t}">${CARGO_TIERS[t]}</span>`).join('');

const UPGRADE_LOCKED = `<button class="btn primary" disabled>업그레이드 🔒<small>기술 「정비 공장」을 배우면 열려요</small></button>`;
function upgradeBlock(b, gold, g) {
  if (g && !g.skills.unlocked('upgrade')) return UPGRADE_LOCKED;
  const cost = b.upgradeCost();
  return `<button class="btn primary" data-action="upgrade" ${gold < cost ? 'disabled' : ''}>
    업그레이드 · ${formatGold(cost)}G
    <small>속도 ${b.rate().toFixed(2)} → ${b.rate(b.level + 1).toFixed(2)}/초 · 보관 ${b.capacity()} → ${b.capacity(b.level + 1)}</small></button>`;
}

const VIEWS = {
  city(c, g) {
    const next = c.nextLevelXp();
    const routes = g.routes.connectedRoutes.filter(r => r.hub === c || (r.spec.otherHubs || []).includes(c)).length;
    const rows = Object.keys(CARGO).map(k => {
      const sat = c.saturationOf(k), fav = c.demand(k) > 1;
      return `<tr class="${fav ? 'fav' : ''}"><td>${sw(k)}${CARGO[k].name}${fav ? ' <em>★×' + c.demand(k) + '</em>' : ''}</td>
        <td class="num">${c.price(k).toFixed(1)}G</td><td>${bar(sat, sat < 0.6 ? 'low' : '')}</td></tr>`;
    }).join('');
    return {
      title: c.name, sub: `마을 · Lv ${c.cityLevel + 1} · 판매가 ×${c.levelMultiplier().toFixed(2)}`,
      body: `<div class="block">${row('성장', `${formatGold(c.xp)} / ${next ? formatGold(next) : '최대'}`)}${bar(next ? c.xp / next : 1)}</div>
        <div class="block"><h5>판매가</h5><table class="tbl"><thead><tr><th>화물</th><th class="num">가격</th><th>시세</th></tr></thead><tbody>${rows}</tbody></table>
        <p class="note">★ 선호 화물은 비싸게 팔려요. 몰아 팔면 시세가 내려가고 서서히 회복돼요.</p></div>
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
          ${row('재고', `${Math.floor(b.stock)} / ${b.capacity()}`)}${row('생산 속도', `${b.rate().toFixed(2)}개/초`)}</div>
        <div class="block actions">${upgradeBlock(b, g.wallet.gold, g)}<button class="btn danger" data-action="demolish">철거 · +${b.refund}G</button></div>`,
    };
  },

  processor(b, g) {
    const def = b.def;
    const status = b.working ? chip('가동 중', 'good') : b.output >= b.capacity() ? chip('완성품 가득', 'warn') : chip('재료 대기', 'warn');
    const inputs = Object.entries(def.inputs).map(([k, n]) => `<div class="mini">${sw(k)}${CARGO[k].name} ×${n}<span>${Math.floor(b.has(k))} / ${b.inputCapacity()}</span>${bar(b.has(k) / b.inputCapacity(), 'thin')}</div>`).join('');
    return {
      title: b.name, sub: `가공 · Lv ${b.level + 1}`,
      body: `<div class="block">${status}<p class="recipe-line">${Object.entries(def.inputs).map(([k, n]) => sw(k) + CARGO[k].name + '×' + n).join(' + ')} → ${sw(def.output)}${CARGO[def.output].name}</p></div>
        <div class="block"><h5>재료</h5>${inputs}</div>
        <div class="block"><h5>${sw(def.output)}완성품</h5>${bar(b.output / b.capacity())}${row('보관', `${Math.floor(b.output)} / ${b.capacity()}`)}${row('가공 속도', `${b.rate().toFixed(2)}개/초`)}</div>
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
        <div class="block actions">${g.skills.unlocked('upgrade') ? `<button class="btn primary" data-action="upgrade" ${g.wallet.gold < cost ? 'disabled' : ''}>업그레이드 · ${formatGold(cost)}G
          <small>용량 ${b.capacity()} → ${b.capacity(b.level + 1)}</small></button>` : UPGRADE_LOCKED}
          <button class="btn danger" data-action="demolish">철거 · +${b.refund}G <small>보관 중인 화물은 사라져요</small></button></div>`,
    };
  },

  route(r, g) {
    const svc = g.services.train;
    const stops = r.stops(g.world).map(b => `<span class="stop ${b.kind}">${escapeHtml(b.name)}</span>`).join('<i class="arrow">→</i>');
    const dir = r.canFlip ? `<div class="block"><h5>갈림길 방향</h5><button class="btn" data-action="flip">반대 방향으로 돌기</button>
        <p class="note">갈림길·고리에서 어느 쪽부터 갈지 바꿔요. 건물을 지나는 순서가 바뀌어요.</p></div>` : '';
    // 종류별 열차 줄: 대수 + 추가/회수
    const trains = TRAIN_MENU.map(type => {
      const def = TRAIN_TYPES[type], n = r.trainsOf(type).length, reason = svc.check(r, type);
      return `<div class="train-row">${loco(type)}<span class="tn"><b>${def.name}</b><small>${tierChips(def)}</small></span><em>${n}대</em>
        <button class="btn sq" data-action="removeTrain" data-type="${type}" ${n ? '' : 'disabled'} title="회수">−</button>
        <button class="btn sq primary" data-action="addTrain" data-type="${type}" ${reason ? 'disabled' : ''} title="${escapeHtml(reason || '')}">+ ${formatGold(svc.cost(type))}G</button></div>`;
    }).join('');
    // 이 노선이 지나는 저장소마다 화물별 넣기/꺼내기/통과
    // 저장소 표에는 이 노선에서 의미 있는 화물만: 노선 건물이 내거나 받는 화물 + 저장소에 있는 화물 + 기본값이 아닌 설정
    const relevant = new Set();
    for (const b of r.stops(g.world)) {
      if (b.def.output) relevant.add(b.def.output);
      if (b.def.inputs) Object.keys(b.def.inputs).forEach(k => relevant.add(k));
    }
    const depots = r.depots().map(d => {
      const keys = Object.keys(CARGO).filter(k => relevant.has(k) || d.stored(k) || r.depotMode(d, k) !== 'store');
      const rows = (keys.length ? keys : []).map(k => `<tr><td>${sw(k)}${CARGO[k].name}<small class="have">${d.stored(k) || ''}</small></td><td><div class="seg tiny">${Object.entries(DEPOT_MODES).map(([m, label]) =>
        `<button data-action="mode" data-depot="${d.key}" data-cargo="${k}" data-mode="${m}" class="${r.depotMode(d, k) === m ? 'on' : ''}">${label}</button>`).join('')}</div></td></tr>`).join('');
      return `<div class="block"><h5>${escapeHtml(d.name)} (${d.total}/${d.capacity()})${d === r.hub ? ' · 출발지' : ''}</h5>${rows ? `<table class="tbl modes"><tbody>${rows}</tbody></table>` : '<p class="note">이 노선에는 아직 오가는 화물이 없어요. 생산·가공 건물을 노선에 붙이면 여기서 넣기/꺼내기를 정할 수 있어요.</p>'}</div>`;
    }).join('');
    const depotNote = r.depots().length ? '<p class="note">넣기: 열차가 실은 화물을 내려둠 · 꺼내기: 그 화물 등급을 실을 수 있는 열차가 가져감 · 통과: 그냥 지나감</p>' : '';
    return {
      title: `${r.kindLabel} 노선`, sub: `${r.hub.name} 출발${(r.spec.otherHubs || []).length ? ' · ' + r.spec.otherHubs.map(c => c.name).join(', ') + ' 경유' : ''}`,
      body: `<div class="block"><div class="stops">${stops}</div>${r.trip.uncovered ? '<p class="note warn">일부 갈래는 열차가 지나가지 않아요. 선로 모양을 단순하게 바꿔 보세요.</p>' : ''}</div>
        <div class="block grid3">
          <div><span>분당 수익</span><b>${formatGold(g.income.perMinute(r.id, r.createdAt))}G</b></div>
          <div><span>1회 운행</span><b>${r.lapTime(1.3).toFixed(0)}~${r.lapTime(0.8).toFixed(0)}초</b></div>
          <div><span>선로</span><b>${r.trackLength}칸</b></div></div>
        <div class="block"><h5>열차 ${r.trains.length} / ${r.maxTrains} <small>· 전체 보유 ${svc.owned}/${svc.fleetLimit}</small></h5>${trains}
          <p class="note">${r.isLoop ? `순환선: ${RULES.loopTilesPerTrain}칸마다 1대까지 (선로를 늘리면 더 넣을 수 있어요)` : '왕복선(되돌아오는 구간이 있는 노선)은 1대만 다녀요. 거점에서 나가 다른 길로 돌아오는 순환선으로 만들면 여러 대를 넣을 수 있어요.'}</p></div>
        ${dir}${depots}${depotNote}`,
    };
  },
};

export class Inspector {
  constructor(root, { game, commands, view }) {
    this.game = game; this.view = view;
    const sel = () => view.selection && view.selection.ref;
    delegate(root, {
      close: () => view.select(null),
      upgrade: () => commands.upgrade(sel()),
      demolish: () => commands.demolish(sel()),
      addTrain: d => commands.addTrain(sel(), d.type),
      removeTrain: d => commands.removeTrain(sel(), d.type),
      flip: () => commands.flip(sel()),
      mode: d => { const depot = sel().depots().find(x => x.key === d.depot); if (depot) commands.setDepotMode(sel(), depot, d.cargo, d.mode); },
    });
  }

  viewKey(sel) { return sel.kind === 'building' ? sel.ref.kind : sel.kind; }

  content() {
    const sel = this.view.selection;
    if (!sel || (sel.kind === 'route' && !sel.ref.connected)) return '';
    const v = VIEWS[this.viewKey(sel)](sel.ref, this.game);
    return `<div class="insp-head"><div><h3>${escapeHtml(v.title)}</h3><p>${escapeHtml(v.sub)}</p></div></div>${v.body}`;
  }
}
