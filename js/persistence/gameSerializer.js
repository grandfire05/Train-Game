// 게임 상태 ↔ 저장 데이터 변환만 담당한다. 지형은 시드로 다시 만들므로 선로 연결·건물·노선 설정만 저장한다.
import { Route } from '../model/route.js';
import { Train } from '../model/train.js';
import { BUILDINGS, extentOf } from '../core/config.js';

export const SAVE_VERSION = 5; // v5: 구역을 플레이어가 골라 개척 (지형 생성 방식이 바뀌어 옛 저장은 새로 시작)

// 옛 저장의 마을 창고 설정({화물: 'store'})은 버리고 저장소 설정({저장소키: {화물: 모드}})만 남긴다
function cleanModes(m) {
  const out = {};
  for (const [k, v] of Object.entries(m || {})) if (v && typeof v === 'object') out[k] = { ...v };
  return out;
}

export class GameSerializer {
  serialize(g) {
    return {
      v: SAVE_VERSION, savedAt: Date.now(), clock: g.clock.now,
      gold: g.wallet.gold,
      goals: [...g.goals.done],
      skills: g.skills ? g.skills.serialize() : [],
      blocks: g.expansion.serialize(),
      cycle: g.cycle.serialize(),
      cleared: g.terrainService.serialize(),
      territories: g.world.territories.filter(t => t.owned).map(t => t.index),
      links: g.world.tileList.filter(t => t.links).map(t => [t.i, t.j, t.links]),
      buildings: g.registry.all().map(b => b.serialize()),
      routes: g.routes.routes.filter(r => r.connected).map(r => r.serialize()),
      tutorial: g.tutorial ? g.tutorial.state() : { done: true },
    };
  }

  restore(g, d) {
    if (!d || d.v !== SAVE_VERSION) return false;
    const tile = (i, j) => g.world.tileAt(i, j);
    g.clock.now = d.clock || 0;
    g.wallet.set(d.gold);
    d.goals.forEach(id => g.goals.done.add(id));
    if (g.skills) g.skills.restore(d.skills); // 기술 효과(MODS)는 건물·열차 복원 전에
    g.cycle.restore(d.cycle);
    g.expansion.restore(d.blocks);     // 개척한 구역 땅부터 다시 만들고
    g.terrainService.restore(d.cleared); // 정리한 칸을 평지로
    for (const i of d.territories) if (g.world.territories[i].explored) g.world.territories[i].owned = true;
    for (const [i, j, m] of d.links) { const t = tile(i, j); if (t) t.links = m; }
    for (const o of d.buildings) {
      const t = tile(o.i, o.j);
      if (!t) continue;
      const [ei, ej] = extentOf(BUILDINGS[o.type] || {}, o.axis);
      if (!BUILDINGS[o.type]) continue;
      const tiles = g.world.area(t, ei, ej);
      if (tiles.some(x => !x)) continue;
      const b = t.building && t.building.type === o.type ? t.building : g.registry.add(g.factory.create(o.type, tiles));
      b.restore(o);
    }
    // 저장된 노선 설정을 '옛 노선'으로 두고 다시 계산한 노선에 넘겨준다
    const previous = d.routes.map(o => ({
      id: o.id, direction: o.direction, modes: cleanModes(o.modes), createdAt: o.createdAt || 0,
      tiles: new Set(o.tiles.map(([i, j]) => tile(i, j)).filter(Boolean)),
      trains: o.trains.map(Train.restore),
    }));
    Route.syncNextId(previous.map(p => p.id));
    g.network.bump();
    g.routes.recompute(previous);
    for (const r of g.routes.routes) {
      const o = d.routes.find(x => x.id === r.id);
      if (o) r.trains.forEach((t, k) => { if (o.trains[k]) t.s = Math.min(o.trains[k].s, r.trip.length - 0.01); });
    }
    // 튜토리얼 칸이 없던 옛 저장은 '완료'로 본다
    if (g.tutorial) g.tutorial.restore(d.tutorial || { done: true });
    return d.savedAt;
  }
}
