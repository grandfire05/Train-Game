// 대륙 사이 배 (v6.5): 항구마다 항로 하나 (목적지 항구 + 실을 화물). 배 한 척이 오가며 나른다.
// 싣기(1초) → 항해 → 내리기(목적지 항구에 자리가 날 때까지) → 돌아오기 → 다시 싣기
import { MODS } from '../core/skills.js';
import { RULES } from '../core/config.js';
import { STATS } from '../core/stats.js';

export class ShippingSystem {
  constructor({ registry }) { this.registry = registry; }

  ports() { return this.registry.ofKind('depot').filter(b => b.def.port); }
  byKey(key) { return this.ports().find(p => p.key === key) || null; }
  travel(a, b) { const [x1, y1] = a.center, [x2, y2] = b.center; return Math.max(RULES.shipMinSec, Math.hypot(x2 - x1, y2 - y1) / RULES.shipSpeed); }

  update(dt) {
    for (const p of this.ports()) {
      const dest = p.lane && this.byKey(p.lane.to);
      if (!dest) { if (p.lane) p.lane = null; p.ship = null; continue; }
      const s = p.ship || (p.ship = { phase: 'load', t: 0, cargo: {} });
      s.t += dt;
      const load = () => { let n = 0; for (const k in s.cargo) n += s.cargo[k]; return n; };
      if (s.phase === 'load') {
        if (s.t < 1) continue;
        let room = RULES.shipCap + MODS.shipCap - load();
        for (const k of Object.keys(p.stock)) {
          if (room <= 0) break;
          if (p.lane.c && !p.lane.c.includes(k)) continue;
          const m = Math.min(room, p.stock[k]);
          if (m > 0) { p.stock[k] -= m; if (!p.stock[k]) delete p.stock[k]; s.cargo[k] = (s.cargo[k] || 0) + m; room -= m; }
        }
        s.t = 0;
        if (load() > 0) { s.phase = 'go'; s.dur = this.travel(p, dest); }
      } else if (s.phase === 'go' || s.phase === 'back') {
        if (s.t >= s.dur) { s.phase = s.phase === 'go' ? 'unload' : 'load'; s.t = 0; }
      } else if (s.phase === 'unload') {
        if (s.t < 1) continue;
        s.t = 0;
        for (const k of Object.keys(s.cargo)) {
          const m = Math.min(s.cargo[k], dest.room);
          if (m > 0) { dest.stock[k] = dest.stored(k) + m; s.cargo[k] -= m; if (!s.cargo[k]) delete s.cargo[k]; STATS.add('shipped', k, m); }
        }
        if (!load()) { s.phase = 'back'; s.dur = this.travel(p, dest); }
      }
    }
  }

  // 그리기용: 바다 위 배 위치 (0~1 진행)
  ships() {
    const out = [];
    for (const p of this.ports()) {
      const s = p.ship, dest = p.lane && this.byKey(p.lane.to);
      if (!s || !dest || (s.phase !== 'go' && s.phase !== 'back')) continue;
      const f = Math.min(1, s.t / s.dur), [a, b] = s.phase === 'go' ? [p, dest] : [dest, p];
      out.push({ from: a.center, to: b.center, f, loaded: s.phase === 'go' });
    }
    return out;
  }
}
