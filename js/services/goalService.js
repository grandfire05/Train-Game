import { eul } from '../core/josa.js';
// v5.5 목표 = 납품 프로젝트. 따로 정한 목표 목록은 없고,
// 가장 많이 진행된(같으면 레벨이 낮은) 마을의 프로젝트를 「지금 할 일」로 보여 주며
// 모자란 화물마다 어떻게 만들지 한 줄 힌트를 붙인다.
import { BUILDINGS, CARGO, RESOURCES, THEMES, LIQUIDS, roleOf } from '../core/config.js';
import { UNLOCKED } from '../core/skills.js';


export class GoalService {
  constructor({ events, registry, routes, world }) {
    Object.assign(this, { events, registry, routes, world });
    this.done = new Set(); // 예전 저장 호환용 (쓰지 않음)
  }

  // continent: 지금 보고 있는 대륙 — 그 대륙 마을이 있으면 그중에서 고른다
  focus(continent = 0) {
    let towns = this.registry.cities().filter(c => c.anchor.owned);
    const here = continent ? towns.filter(c => c.continent === continent) : [];
    if (here.length) towns = here;
    towns.sort((a, b) => (b.projectProgress() - a.projectProgress()) || (a.cityLevel - b.cityLevel));
    return towns[0] || null;
  }

  current(continent = 0) {
    const c = this.focus(continent);
    if (!c) return null;
    const p = c.project;
    const items = Object.entries(p.need).map(([k, n]) => ({ k, n, got: Math.min(n, c.delivered[k] || 0) }));
    // 아직 만드는 곳이 없는 화물부터 힌트 (이미 있는 화물은 모자라도 뒤로)
    const missing = items.filter(x => x.got < x.n);
    const miss = missing.find(x => !this.hasSource(x.k)) || missing[0];
    return { city: c, project: p, pct: Math.round(c.projectProgress() * 100), items, hint: miss ? this.hintFor(miss.k) : '' };
  }

  hasSource(k) { return this.registry.all().some(b => (b.kind === 'producer' && b.output === k && b.connected) || (b.kind === 'processor' && b.product === k)); }

  // 화물 k를 만드는 방법 한 줄
  hintFor(k) {
    const name = CARGO[k] ? CARGO[k].name : k;
    const entry = Object.entries(BUILDINGS).find(([, d]) => d.output === k) || Object.entries(BUILDINGS).find(([, d]) => d.byproduct && d.byproduct[k]) || Object.entries(BUILDINGS).find(([, d]) => (d.alts || []).some(a => a.output === k));
    if (!entry) return `${name}: 마을에 실어 오세요`;
    const [, d] = entry, theme = d.theme;
    if (this.hasSource(k)) {
      const users = this.registry.all().filter(b => b.kind === 'processor' && b.inputs && b.inputs[k]).map(b => b.name);
      return users.length ? `${name}: ${users[0]}에서 다 쓰이고 있어요 — ${d.name}${eul(d.name)} 늘리거나 열차 운행 설정에서 ${users[0]}${eul(users[0])} 「싣기만」으로` : `${name}: ${d.name}${eul(d.name)} 늘리거나 화물칸을 더 붙여 보세요`;
    }
    if (theme && this.world && !this.world.usedThemes().has(theme)) return `${name}: ${THEMES[theme].name} 지역을 개척하면 나와요`;
    if (LIQUIDS.has(k) && !UNLOCKED.has('wagon:tank')) return `${name}: 액체라 탱크차가 있어야 실어요 — 연구 「탱크차」`;
    if (d.kind === 'producer') return `${name}: ${RESOURCES[d.resource] ? RESOURCES[d.resource].name : name} 칸에 ${d.name}${eul(d.name)} 짓고 바로 옆으로 선로를`;
    const inputs = Object.keys(d.inputs).map(x => CARGO[x].name).join('+');
    if (roleOf(d) === 'craft' && theme && !UNLOCKED.has(`craft:${theme}`)) return `${name}: 연구 「${THEMES[theme].name} 제작 공정」 → ${d.name} (${inputs})`;
    return `${name}: 직선 선로 위에 ${d.name} 짓기 (${inputs})`;
  }

  // 예전 호출부 호환
  progress() { return { done: 0, total: 0 }; }
  list() { return []; }
}
