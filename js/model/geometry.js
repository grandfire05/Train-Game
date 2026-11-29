// 선로 한 칸의 기하 (평면 좌표). 순수 함수만 둔다.
import { D4 } from '../core/util.js';
import { RULES } from '../core/config.js';

// inDir: 이 칸으로 들어올 때의 진행 방향, outDir: 나갈 때의 진행 방향. null이면 칸 중심에서 시작/끝(마을·차막이).
export function makeSegment(tile, inDir, outDir) {
  const cx = tile.i + 0.5, cy = tile.j + 0.5;
  if (inDir === null) {
    return { p0: [cx, cy], p1: [cx + D4[outDir][0] * 0.5, cy + D4[outDir][1] * 0.5], straight: true, half: true,
      len: 0.5, speed: RULES.citySpeed, axis: D4[outDir][0] ? 'i' : 'j' };
  }
  if (outDir === null) {
    return { p0: [cx - D4[inDir][0] * 0.5, cy - D4[inDir][1] * 0.5], p1: [cx, cy], straight: true, half: true,
      len: 0.5, speed: RULES.citySpeed, axis: D4[inDir][0] ? 'i' : 'j' };
  }
  const p0 = [cx - D4[inDir][0] * 0.5, cy - D4[inDir][1] * 0.5];
  const p1 = [cx + D4[outDir][0] * 0.5, cy + D4[outDir][1] * 0.5];
  if (inDir === outDir) return { p0, p1, straight: true, len: 1, speed: 1, axis: D4[inDir][0] ? 'i' : 'j' };
  const corner = [cx + (-D4[inDir][0] + D4[outDir][0]) * 0.5, cy + (-D4[inDir][1] + D4[outDir][1]) * 0.5];
  const a0 = Math.atan2(p0[1] - corner[1], p0[0] - corner[0]);
  let da = Math.atan2(p1[1] - corner[1], p1[0] - corner[0]) - a0;
  while (da > Math.PI) da -= 2 * Math.PI;
  while (da < -Math.PI) da += 2 * Math.PI;
  return { p0, p1, straight: false, corner, a0, da, len: Math.PI / 4, speed: RULES.curveSpeed };
}

export function pointOnSegment(g, t) {
  if (g.straight) {
    return { x: g.p0[0] + (g.p1[0] - g.p0[0]) * t, y: g.p0[1] + (g.p1[1] - g.p0[1]) * t,
      dx: g.p1[0] - g.p0[0], dy: g.p1[1] - g.p0[1] };
  }
  const a = g.a0 + g.da * t;
  return { x: g.corner[0] + 0.5 * Math.cos(a), y: g.corner[1] + 0.5 * Math.sin(a), dx: -Math.sin(a) * g.da, dy: Math.cos(a) * g.da };
}

export function segmentKey(tile, g) {
  return tile.key + '|' + [g.p0.join(), g.p1.join()].sort().join('|');
}
