// 선택 정보. 선택 대상 종류별 뷰를 전략 맵으로 둔다 — 새 대상은 뷰 함수만 추가 (OCP).
// 화면 배치는 Sidebar가 정하고, 이 클래스는 내용과 동작만 책임진다.
import { delegate, icon } from './dom.js';
import { CARGO, CARGO_MODES } from '../core/config.js';
import { formatGold, escapeHtml } from '../core/util.js';

const sw = k => `<i class="sw" style="background:${CARGO[k].color}"></i>`;
const bar = (frac, cls = '') => `<div class="bar ${cls}"><i style="width:${Math.round(Math.max(0, Math.min(1, frac)) * 100)}%"></i></div>`;
const row = (label, value) => `<div class="row"><span>${label}</span><b>${value}</b></div>`;
const chip = (text, tone = '') => `<span class="chip ${tone}">${text}</span>`;

function upgradeBlock(b, gold) {
  const cost = b.upgradeCost();
  return `<button class="btn primary" data-action="upgrade" ${gold < cost ? 'disabled' : ''}>
    업그레이드 · ${formatGold(cost)}G
    <small>속도 ${b.rate().toFixed(2)} → ${b.rate(b.level + 1).toFixed(2)}/초 · 보관 ${b.capacity()} → ${b.capacity(b.level + 1)}</small></button>`;
}

const VIEWS = {
  city(c, g) {
    const next = c.nextLevelXp();
    const routes = g.routes.connectedRoutes.filter(r => r.city === c || (r.spec.otherCities || []).includes(c)).length;
    const rows = Object.keys(CARGO).map(k => {
      const sat = c.saturationOf(k), fav = c.demand(k) > 1;
      return `<tr class="${fav ? 'fav' : ''}"><td>${sw(k)}${CARGO[k].name}${fav ? ' <em>★×' + c.demand(k) + '</em>' : ''}</td>
        <td class="num">${c.price(k).toFixed(1)}G</td><td>${bar(sat, sat < 0.6 ? 'low' : '')}</td><td class="num">${c.stored(k) || ''}</td></tr>`;
    }).join('');
    return {
      title: c.name, sub: `마을 · Lv ${c.cityLevel + 1} · 판매가 ×${c.levelMultiplier().toFixed(2)}`,
      body: `<div class="block">${row('성장', `${formatGold(c.xp)} / ${next ? formatGold(next) : '최대'}`)}${bar(next ? c.xp / next : 1)}</div>
        <div class="block"><h5>판매가</h5><table class="tbl"><thead><tr><th>화물</th><th class="num">가격</th><th>시세</th><th class="num">창고</th></tr></thead><tbody>${rows}</tbody></table>
        <p class="note">★ 선호 화물은 비싸게 팔려요. 몰아 팔면 시세가 내려가고 서서히 회복돼요.</p></div>
        <div class="block">${row('연결된 노선', routes + '개')}<p class="note">선로가 마을에 닿으면 열차가 들어와 화물을 팔고 다시 나가요.</p></div>`,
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
        <div class="block actions">${upgradeBlock(b, g.wallet.gold)}<button class="btn danger" data-action="demolish">철거 · +${b.refund}G</button></div>`,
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
        <div class="block actions">${upgradeBlock(b, g.wallet.gold)}<button class="btn danger" data-action="demolish">철거 · +${b.refund}G</button></div>`,
    };
  },

  route(r, g) {
    const svc = g.services.train, reason = svc.check(r), cost = svc.cost();
    const stops = r.stops(g.world).map(b => `<span class="stop ${b.kind}">${escapeHtml(b.name)}</span>`).join('<i class="arrow">→</i>');
    const dir = r.canFlip ? `<div class="block"><h5>갈림길 방향</h5><button class="btn" data-action="flip">반대 방향으로 돌기</button>
        <p class="note">갈림길·고리에서 어느 쪽부터 갈지 바꿔요. 건물을 지나는 순서가 바뀌어요.</p></div>` : '';
    const modes = Object.keys(CARGO).map(k => `<tr><td>${sw(k)}${CARGO[k].name}</td><td><div class="seg tiny">${Object.entries(CARGO_MODES).map(([m, label]) =>
      `<button data-action="mode" data-cargo="${k}" data-mode="${m}" class="${r.modeOf(k) === m ? 'on' : ''}">${label}</button>`).join('')}</div></td></tr>`).join('');
    return {
      title: `${r.kindLabel} 노선`, sub: `${r.city.name} 출발${(r.spec.otherCities || []).length ? ' · ' + r.spec.otherCities.map(c => c.name).join(', ') + ' 경유' : ''}`,
      body: `<div class="block"><div class="stops">${stops}</div>${r.trip.uncovered ? '<p class="note warn">일부 갈래는 열차가 지나가지 않아요. 선로 모양을 단순하게 바꿔 보세요.</p>' : ''}</div>
        <div class="block grid3">
          <div><span>분당 수익</span><b>${formatGold(g.income.perMinute(r.id, r.createdAt))}G</b></div>
          <div><span>1회 운행</span><b>${r.lapTime().toFixed(1)}초</b></div>
          <div><span>선로</span><b>${r.trackLength}칸</b></div></div>
        <div class="block"><h5>열차 ${r.trains.length} / ${r.maxTrains}</h5><div class="split">
          <button class="btn primary" data-action="addTrain" ${reason ? 'disabled' : ''}>열차 추가 · ${formatGold(cost)}G</button>
          <button class="btn" data-action="removeTrain" ${r.trains.length ? '' : 'disabled'}>열차 회수</button></div>
          ${r.maxTrains === 1 ? '<p class="note">되돌아오는 구간이 있는 노선은 1대만 다녀요. 마을에서 나가 다른 길로 마을에 돌아오는 고리는 여러 대가 다닐 수 있어요.</p>' : ''}</div>
        ${dir}
        <div class="block"><h5>마을 도착 시 화물 처리</h5><table class="tbl modes"><tbody>${modes}</tbody></table>
          <p class="note">보관: 마을 창고에 내려둠 · 가져가기: 창고에서 실어 출발. 다른 노선과 화물을 주고받을 때 써요.</p></div>`,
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
      addTrain: () => commands.addTrain(sel()),
      removeTrain: () => commands.removeTrain(sel()),
      flip: () => commands.flip(sel()),
      mode: d => commands.setMode(sel(), d.cargo, d.mode),
    });
  }

  viewKey(sel) { return sel.kind === 'building' ? sel.ref.kind : sel.kind; }

  content() {
    const sel = this.view.selection;
    if (!sel || (sel.kind === 'route' && !sel.ref.connected)) return '';
    const v = VIEWS[this.viewKey(sel)](sel.ref, this.game);
    return `<div class="insp-head"><div><h3>${escapeHtml(v.title)}</h3><p>${escapeHtml(v.sub)}</p></div>
      <button class="icon-btn" data-action="close" title="닫기 (Esc)">${icon('close')}</button></div>${v.body}`;
  }
}
