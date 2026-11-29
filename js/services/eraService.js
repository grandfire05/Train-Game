// 시대 (v6.3 → v6.9): 지금 시대와 시대마다 시작한 날.
// 시대를 넘기는 규칙(조건 확인 → 새 대륙 → 기록)은 여기 한 곳에만 있다. 화면 연출은 'era:changed' 이벤트를 듣는 쪽이 맡는다.
import { ERAS, CARGO, dateText } from '../core/config.js';

// 마을들이 지금까지 산 양 (마을마다 누적 판매 기록)
const soldTotal = (registry, k) => registry.cities().reduce((a, c) => a + ((c.soldTotal && c.soldTotal[k]) || 0), 0);

export class EraService {
  constructor({ events, cycle, world, generator, routes, registry }) {
    Object.assign(this, { events, cycle, world, generator, routes, registry });
    this.log = [{ n: 1, day: 1 }];
  }
  get current() { return this.log[this.log.length - 1].n; }
  get info() { return ERAS[this.current - 1]; }
  get next() { return ERAS[this.current] || null; }

  // 다음 시대 조건 목록 [{ text, ok }]. skills는 시대보다 나중에 만들어지므로 부를 때 넘긴다
  gate(skills) {
    const nx = this.next; if (!nx || !nx.gate) return null;
    const g = nx.gate, list = [], reg = this.registry;
    for (const id of g.research || []) list.push({ text: `연구 「${skills.nameOf(id)}」`, ok: skills.has(id) });
    if (g.deliver) for (const [k, n] of Object.entries(g.deliver)) { const got = Math.round(soldTotal(reg, k)); list.push({ text: `${CARGO[k].name} ${n}개 판매 (지금 ${Math.min(got, n)})`, ok: got >= n }); }
    if (g.projects) { const n = reg.cities().reduce((a, c) => a + c.cityLevel, 0); list.push({ text: `납품 프로젝트 ${g.projects}개 완성 (지금 ${n}개)`, ok: n >= g.projects }); }
    // v7.8 새 대륙 최소치: 지금 시대 대륙 마을의 프로젝트만 센 수
    if (g.local) { const here = ERAS[this.current - 1], n = reg.cities().filter(c => c.continent === this.current).reduce((a, c) => a + c.cityLevel, 0); list.push({ text: `그중 ${here.continent} 마을 ${g.local}개 (지금 ${n}개)`, ok: n >= g.local }); }
    return { era: nx, list, ready: list.every(x => x.ok) };
  }

  // 조건을 채웠으면 새 대륙을 만들고 다음 시대로. 실패 이유를 돌려준다
  advance(skills) {
    const gate = this.gate(skills);
    if (!gate) return { ok: false, reason: '다음 시대는 아직 준비 중이에요' };
    if (!gate.ready) return { ok: false, reason: '다음 시대 조건을 먼저 채워 주세요' };
    this.openContinent(gate.era);
    this.log.push({ n: gate.era.n, day: this.cycle.day });
    this.routes.recompute();
    this.events.emit('era:changed', { era: gate.era, day: this.cycle.day, center: this.world.continentCenter(gate.era.n) });
    return { ok: true, era: gate.era };
  }
  // 미리보기용: 조건 없이 n번째 시대까지 바로 (기록·대륙만, 연출 없음)
  jumpTo(n) { while (this.current < n && this.next) { const e = this.next; this.openContinent(e); this.log.push({ n: e.n, day: this.cycle.day }); } this.routes.recompute(); }
  openContinent(era) { this.generator.addContinent(this.world, era.n, era.center, era.continent); }

  // 시대마다 [이름, 시작 날짜, 지낸 날 수, 지금 시대인가]
  history() {
    return this.log.map((e, i) => {
      const end = i + 1 < this.log.length ? this.log[i + 1].day : this.cycle.day + 1;
      return { name: ERAS[e.n - 1].name, from: dateText(e.day), days: Math.max(1, end - e.day), now: i === this.log.length - 1 };
    });
  }
  serialize() { return this.log.map(e => [e.n, e.day]); }
  // 불러오기: 기록을 되살리고, 지나온 시대의 대륙을 같은 시드로 다시 만든다
  restore(a) {
    if (Array.isArray(a) && a.length) this.log = a.map(([n, day]) => ({ n, day }));
    for (let n = 2; n <= this.current; n++) this.openContinent(ERAS[n - 1]);
  }
}
