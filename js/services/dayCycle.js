// 하루 = 낮(운행) + 밤(정비). Stacklands처럼 시간이 흐르는 구간과 멈춰서 꾸미는 구간을 나눈다.
//  · 낮: 열차가 달리고 돈을 번다. 짓기·사기는 못 하고 운행 조정(방향·저장소 설정·배속)만.
//  · 낮이 끝나면 유지비(열차·선로·건물)를 내고 밤이 된다.
//  · 밤: 시간이 멈춘다. 번 돈으로 선로·건물·열차·땅·기술을 꾸민 뒤 [새 날 시작].
import { RULES, BUILDINGS, TRAIN_TYPES } from '../core/config.js';
import { MODS } from '../core/skills.js';

export class DayCycle {
  constructor({ events, wallet, registry, routes, world, income }) {
    Object.assign(this, { events, wallet, registry, routes, world, income });
    this.day = 1;          // 지금(또는 다음에 시작할) 날
    this.phase = 'night';  // 'day' | 'night' — 처음엔 첫날 준비하는 밤
    this.elapsed = 0;      // 이번 낮에 흐른 게임 시간(초)
    this.earnedToday = 0;
    this.lastReport = null;
    events.on('income', ({ amount }) => { if (this.phase === 'day') this.earnedToday += amount; });
  }

  get isDay() { return this.phase === 'day'; }
  get isNight() { return this.phase === 'night'; }
  // 낮 길이(초). 첫날은 짧게, 기술로 늘릴 수 있다
  get dayLength() { return (this.day === 1 ? RULES.firstDaySec : RULES.daySec) + MODS.dayLength; }
  get progress() { return this.isDay ? Math.min(1, this.elapsed / this.dayLength) : 1; }
  get remaining() { return Math.max(0, this.dayLength - this.elapsed); }

  startDay() {
    if (!this.isNight) return false;
    this.phase = 'day'; this.elapsed = 0; this.earnedToday = 0;
    this.events.emit('day:started', this.day);
    return true;
  }

  // 낮 동안 게임 시간이 흐를 때마다 호출. 끝나면 남은 시간을 돌려준다(그만큼은 흐르지 않음)
  advance(dt) {
    if (!this.isDay) return 0;
    const used = Math.min(dt, this.remaining);
    this.elapsed += used;
    if (this.elapsed >= this.dayLength - 1e-6) this.endDay();
    return used;
  }

  // ── 유지비 ──
  upkeep() {
    const cut = Math.min(0.75, MODS.upkeepDiscount);
    let trains = 0, trainCount = 0;
    for (const r of this.routes.connectedRoutes) for (const t of r.trains) { trains += TRAIN_TYPES[t.type].cost * RULES.trainUpkeep; trainCount++; }
    const links = this.world.tileList.reduce((n, t) => n + t.linkCount, 0) / 2;
    const track = links * RULES.trackUpkeep;
    let buildings = 0, buildingCount = 0;
    for (const b of this.registry.all()) if (b.kind !== 'city') { buildings += BUILDINGS[b.type].cost * RULES.buildingUpkeep * (1 + b.level * 0.5); buildingCount++; }
    const k = 1 - cut;
    const items = [
      { label: `열차 ${trainCount}대`, amount: Math.round(trains * k) },
      { label: `선로 ${Math.round(links)}칸`, amount: Math.round(track * k) },
      { label: `건물 ${buildingCount}채`, amount: Math.round(buildings * k) },
    ];
    return { items, total: items.reduce((a, x) => a + x.amount, 0) };
  }

  endDay() {
    const up = this.upkeep();
    // 유지비는 모자라도 낸다 (골드가 마이너스면 빚 — 갚을 때까지 아무것도 살 수 없음)
    this.wallet.set(this.wallet.gold - up.total);
    this.lastReport = { day: this.day, earned: Math.round(this.earnedToday), upkeep: up, net: Math.round(this.earnedToday - up.total), gold: this.wallet.gold };
    this.phase = 'night'; this.day++;
    this.events.emit('day:ended', this.lastReport);
  }

  serialize() { return { day: this.day, phase: this.phase, elapsed: this.elapsed, earned: this.earnedToday }; }
  restore(o) {
    if (!o) return;
    this.day = o.day || 1; this.phase = o.phase === 'day' ? 'day' : 'night';
    this.elapsed = o.elapsed || 0; this.earnedToday = o.earned || 0;
  }
}
