// 기술 배우기. 방사형 가지(테마별)는 그 테마 구역을 열면 열리고, 이어진 앞 칸 중 하나를 배우면 다음 칸을 배울 수 있다.
// 포인트는 게임 상태(마을 레벨·달성 목표·개척한 테마 구역)에서 계산하고,
// 배운 기술 목록만 저장한다. 효과는 core/skills.js의 MODS로 퍼진다.
import { SKILLS, SKILL_BY_ID, SKILL_POINTS, applySkills } from '../core/skills.js';
import { THEMES } from '../core/config.js';

export class SkillService {
  constructor({ events, world, registry, goals }) {
    Object.assign(this, { events, world, registry, goals });
    this.learned = new Set();
  }

  breakdown() {
    const levels = this.registry.ofKind('city').reduce((a, c) => a + c.cityLevel, 0);
    const goals = this.goals.done.size, themes = Math.max(0, this.world.ownedThemes() - 1);
    return { levels: levels * SKILL_POINTS.perCityLevel, goals: goals * SKILL_POINTS.perGoal, themes: themes * SKILL_POINTS.perNewTheme };
  }
  earned() { const b = this.breakdown(); return b.levels + b.goals + b.themes; }
  spent() { let n = 0; for (const id of this.learned) n += SKILL_BY_ID[id].cost; return n; }
  get points() { return Math.max(0, this.earned() - this.spent()); }

  has(id) { return this.learned.has(id); }
  // 가지(테마)는 그 테마 구역을 하나라도 열면 열린다
  branchOpen(theme) { return this.world.territories.some(t => t.owned && t.type === theme); }
  // 배울 수 없는 이유 (배울 수 있으면 null)
  check(id) {
    const s = SKILL_BY_ID[id];
    if (!s) return '없는 기술이에요';
    if (this.has(id)) return '이미 배웠어요';
    if (!this.branchOpen(s.branch)) return `${THEMES[s.branch].name} 구역을 열면 이 가지가 열려요`;
    if (s.from.length && !s.from.some(f => this.has(f))) return '이어진 앞 칸을 먼저 배워야 해요';
    if (this.points < s.cost) return `기술 포인트가 ${s.cost - this.points} 모자라요`;
    return null;
  }
  learn(id) {
    const reason = this.check(id);
    if (reason) return { ok: false, reason };
    this.learned.add(id);
    applySkills(this.learned);
    this.events.emit('skills:changed', SKILL_BY_ID[id]);
    return { ok: true, skill: SKILL_BY_ID[id] };
  }
  // 배울 수 있는 기술이 하나라도 있나 (버튼 알림용)
  anyLearnable() { return SKILLS.some(s => !this.check(s.id)); }

  serialize() { return [...this.learned]; }
  restore(list) {
    this.learned = new Set((list || []).filter(id => SKILL_BY_ID[id]));
    applySkills(this.learned);
  }
}
