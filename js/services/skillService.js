// 기술 배우기. 포인트는 게임 상태(해금한 영토·새 테마 구역·달성 목표)에서 계산하고, 배운 기술 목록만 저장한다.
// - 가운데 기본 칸은 처음부터 보인다. 기능 해금(unlocked)도 여기서 묻는다.
// - 숲 가지는 기본 칸을 다 배우면, 다른 테마 가지는 그 테마 땅을 처음 사면 보이고 배울 수 있다.
// 효과는 core/skills.js의 MODS로 퍼진다.
import { SKILLS, SKILL_BY_ID, SKILL_POINTS, CORE_IDS, applySkills, skillLines } from '../core/skills.js';
import { THEMES } from '../core/config.js';

export class SkillService {
  constructor({ events, world, registry, goals }) {
    Object.assign(this, { events, world, registry, goals });
    this.learned = new Set();
    this.freeAll = false; // 미리보기: 모든 기능 해금
  }

  breakdown() {
    const land = Math.max(0, this.world.ownedCount() - 1); // 시작 영토 제외
    const goals = this.goals.done.size, themes = Math.max(0, this.world.ownedThemes() - 1);
    return { land: land * SKILL_POINTS.perTerritory, goals: goals * SKILL_POINTS.perGoal, themes: themes * SKILL_POINTS.perNewTheme };
  }
  earned() { const b = this.breakdown(); return b.land + b.goals + b.themes; }
  spent() { let n = 0; for (const id of this.learned) n += SKILL_BY_ID[id].cost; return n; }
  get points() { return Math.max(0, this.earned() - this.spent()); }

  has(id) { return this.learned.has(id); }
  // 기능 해금 여부 (배속 3×·5×, 업그레이드, 지형 정리, 오프라인 수익, 노선 목록)
  unlocked(feature) { return this.freeAll || SKILLS.some(s => s.unlock === feature && this.learned.has(s.id)); }
  coreDone() { return CORE_IDS.every(id => this.learned.has(id)); }
  // 가지가 보이는가 (= 배울 수 있는가)
  branchOpen(branch) {
    if (branch === 'core') return true;
    if (branch === 'forest') return this.freeAll || this.coreDone();
    return this.world.territories.some(t => t.owned && t.type === branch);
  }
  // 배울 수 없는 이유 (배울 수 있으면 null)
  check(id) {
    const s = SKILL_BY_ID[id];
    if (!s) return '없는 기술이에요';
    if (this.has(id)) return '이미 배웠어요';
    if (!this.branchOpen(s.branch)) return s.branch === 'forest' ? '가운데 기본 기술 10개를 모두 배우면 열려요' : `${THEMES[s.branch].name} 땅을 사면 열려요`;
    if (s.from.length && !s.from.some(f => this.has(f))) return '선으로 이어진 앞 칸을 먼저 배워야 해요';
    if (this.points < s.cost) return `기술 포인트가 ${s.cost - this.points} 모자라요`;
    return null;
  }
  learn(id) {
    const reason = this.check(id);
    if (reason) return { ok: false, reason };
    const before = this.coreDone();
    this.learned.add(id);
    applySkills(this.learned);
    const s = SKILL_BY_ID[id];
    this.events.emit('skills:changed', s);
    if (!before && this.coreDone()) this.events.emit('skills:branch', 'forest');
    return { ok: true, skill: s, lines: skillLines(s) };
  }
  anyLearnable() { return SKILLS.some(s => !this.check(s.id)); }

  serialize() { return [...this.learned]; }
  restore(list) {
    this.learned = new Set((list || []).filter(id => SKILL_BY_ID[id]));
    applySkills(this.learned);
  }
}
