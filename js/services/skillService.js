// 연구 배우기 (v5.1). 포인트 = 납품 프로젝트 완성 수. 배운 연구 목록만 저장한다.
// 예전(기술 트리) 저장의 배운 기술은 없는 id라 버려지고, 포인트는 새 기준으로 다시 계산된다.
import { SKILLS, SKILL_BY_ID, SKILL_POINTS, UNLOCKED, applySkills, skillLines } from '../core/skills.js';
import { THEMES } from '../core/config.js';

export class SkillService {
  constructor({ events, world, registry, eras = null }) {
    this.eras = eras;
    Object.assign(this, { events, world, registry });
    this.learned = new Set();
    this.freeAll = false; // 미리보기: 모든 기능 해금
  }

  breakdown() { return { projects: this.registry.cities().reduce((n, c) => n + c.cityLevel, 0) * SKILL_POINTS.perProject }; }
  earned() { return this.breakdown().projects; }
  spent() { let n = 0; for (const id of this.learned) n += SKILL_BY_ID[id].cost; return n; }
  get points() { return Math.max(0, this.earned() - this.spent()); }

  has(id) { return this.learned.has(id); }
  // 기능 해금 여부: 'upgrade' · 'clear' · 'pass:water' · 'craft:forest' …
  unlocked(feature) { return this.freeAll || UNLOCKED.has(feature); }
  themeOpen(th) { return this.world.territories.some(t => t.owned && t.type === th); }

  // 배울 수 없는 이유 (배울 수 있으면 null)
  check(id) {
    const s = SKILL_BY_ID[id];
    if (!s) return '없는 연구예요';
    if (this.has(id)) return '이미 연구했어요';
    if (!this.regionReady(s)) return s.era && (this.eras ? this.eras.current : 1) < s.era ? '다음 시대에 열려요' : s.theme ? `${THEMES[s.theme].name} 지역을 개척하면 보여요` : '이 지형이 있는 지역을 개척하면 보여요';
    if (s.theme && !(s.eraAlt && this.eras && this.eras.current >= s.eraAlt) && !this.themeOpen(s.theme)) return `${THEMES[s.theme].name} 지역을 열어야 연구할 수 있어요`;
    const miss = (s.req || []).filter(r => !this.has(r));
    if (miss.length) return `먼저 「${miss.map(r => SKILL_BY_ID[r].name).join('」·「')}」 연구가 필요해요`;
    if (s.any && !s.any.some(r => this.has(r))) return `「${s.any.filter(r => this.visible(r) || this.has(r)).map(r => SKILL_BY_ID[r].name).join('」·「') || '앞 연구'}」 중 하나를 먼저 연구해야 해요`;
    if (this.points < s.cost) return `연구 포인트가 ${s.cost - this.points} 모자라요 (납품 프로젝트를 완성하면 +1)`;
    return null;
  }
  learn(id) {
    const reason = this.check(id);
    if (reason) return { ok: false, reason };
    this.learned.add(id);
    applySkills(this.learned);
    const s = SKILL_BY_ID[id];
    this.events.emit('skills:changed', s);
    return { ok: true, skill: s, lines: skillLines(s) };
  }
  // v5.7 테마 관련 연구가 쓰일 지역이 열렸나: 제작 공정 = 그 지역, 지형 통과 = 그 지형이 있는 개척 지역
  regionReady(s) {
    const era = this.eras ? this.eras.current : 1;
    if (s.era && era < s.era) return false;
    if (s.eraAlt && era >= s.eraAlt) return true;
    if (s.theme) return this.world.usedThemes().has(s.theme);
    if (s.ground) return this.world.tileList.some(t => t.territory.type && t.ground === s.ground);
    return true;
  }
  // v5.6 바로 앞 연구를 마쳐야 이름·설명이 보인다 (v5.7 + 관련 지역이 열려 있어야)
  visible(id) { const s = SKILL_BY_ID[id]; return !!s && (s.req || []).every(r => this.has(r)) && (!s.any || s.any.some(r => this.has(r))) && this.regionReady(s); }
  nameOf(id) { return SKILL_BY_ID[id] ? SKILL_BY_ID[id].name : id; }
  anyLearnable() { return SKILLS.some(s => !this.check(s.id)); }

  serialize() { return [...this.learned]; }
  // 대형 시설이 바뀌면 효과를 다시 계산
  reapply() { applySkills(this.learned); this.events.emit('skills:changed', null); }
  restore(list) {
    this.learned = new Set((list || []).filter(id => SKILL_BY_ID[id]));
    applySkills(this.learned);
  }
}
