// 선로망: 칸 사이 연결을 추가·삭제하고, 선로를 따라 경로를 찾는다. 노선 계산은 RouteBuilder가 한다.
import { RULES } from '../core/config.js';
import { dirBetween } from '../core/util.js';
import { opposite } from '../world/world.js';

export class TrackNetwork {
  constructor(world) { this.world = world; this.version = 0; }

  bump() { this.version++; }

  // 두 칸이 선로로 실제 연결되어 있는가 (마을 쪽은 마을이 연결을 저장하지 않음)
  connected(a, d) {
    if (!a.hasLink(d)) return false;
    const n = this.world.neighbor(a, d);
    return !!n && (n.isHub || n.hasLink(opposite(d)));
  }

  // 칸에 선로를 둘 수 있는가 (가공 시설 칸은 축 방향 직선만)
  acceptsMask(tile, mask) {
    if (!tile || !tile.owned || !tile.trackable || tile.resource) return false;
    const b = tile.building;
    if (!b) return true;
    if (b.kind !== 'processor') return false;
    return mask === (b.axis === 'i' ? 5 : 10);
  }

  // 경로(인접 칸 목록)를 선로로 잇는다. 이미 있는 연결은 건너뛴다. 반환: 새로 생긴 연결 목록
  commit(path) {
    const added = [];
    for (let k = 0; k + 1 < path.length; k++) {
      const a = path[k], b = path[k + 1], d = dirBetween(a, b);
      if (a.isHub && b.isHub) continue;
      if (a.isHub) { if (!b.hasLink(opposite(d))) { b.links |= 1 << opposite(d); added.push([b, opposite(d)]); } continue; }
      if (b.isHub) { if (!a.hasLink(d)) { a.links |= 1 << d; added.push([a, d]); } continue; }
      if (a.hasLink(d) && b.hasLink(opposite(d))) continue;
      a.links |= 1 << d; b.links |= 1 << opposite(d);
      added.push([a, d]);
    }
    if (added.length) this.bump();
    return added;
  }

  // commit 되돌리기
  revert(added) {
    for (const [a, d] of added) {
      a.links &= ~(1 << d);
      const n = this.world.neighbor(a, d);
      if (n && !n.isHub) n.links &= ~(1 << opposite(d));
    }
    this.bump();
  }

  // 칸들의 선로를 모두 걷어낸다. 반환: 걷어낸 연결 수 (양쪽 칸이 다 지워져도 한 번만 셈)
  clear(tiles) {
    const keys = new Set();
    for (const t of tiles) {
      for (const d of t.dirs()) {
        const n = this.world.neighbor(t, d);
        if (n && !n.isHub && n.hasLink(opposite(d))) {
          keys.add([t.key, n.key].sort().join('|'));
          n.links &= ~(1 << opposite(d));
        } else keys.add(t.key + '>' + d);
      }
      t.links = 0;
    }
    this.bump();
    return keys.size;
  }

  // 없어진 거점 칸들을 향하던 이웃 선로의 연결을 끊는다. 반환: 끊은 연결 수
  detach(tiles) {
    let n = 0;
    for (const t of tiles) for (let d = 0; d < 4; d++) {
      const nb = this.world.neighbor(t, d);
      if (nb && !tiles.includes(nb) && nb.hasLink(opposite(d))) { nb.links &= ~(1 << opposite(d)); n++; }
    }
    this.bump();
    return n;
  }

    refundFor(connections) { return connections * RULES.trackCost; }

  // 선로를 따라 a에서 b까지 최단 경로 (구간 삭제용)
  pathAlongTrack(a, b) {
    if (!a || !b || !a.hasTrack || !b.hasTrack) return null;
    const prev = new Map([[a, null]]), queue = [a];
    while (queue.length) {
      const t = queue.shift();
      if (t === b) break;
      for (const d of t.dirs()) {
        const n = this.world.neighbor(t, d);
        if (n && !n.isHub && n.hasLink(opposite(d)) && !prev.has(n)) { prev.set(n, t); queue.push(n); }
      }
    }
    if (!prev.has(b)) return null;
    const out = [];
    for (let t = b; t; t = prev.get(t)) out.push(t);
    return out.reverse();
  }

  // 선로가 있는 칸 중 화면상 가장 가까운 칸 (같은 선로망 안에서)
  nearestReachable(start, plane) {
    if (!start || !start.hasTrack) return null;
    let best = start, bestD = Infinity;
    const seen = new Set([start]), queue = [start];
    while (queue.length) {
      const t = queue.shift();
      const dd = (t.i + 0.5 - plane[0]) ** 2 + (t.j + 0.5 - plane[1]) ** 2;
      if (dd < bestD) { bestD = dd; best = t; }
      for (const d of t.dirs()) {
        const n = this.world.neighbor(t, d);
        if (n && !n.isHub && n.hasLink(opposite(d)) && !seen.has(n)) { seen.add(n); queue.push(n); }
      }
    }
    return best;
  }
}
