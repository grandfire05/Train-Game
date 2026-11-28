// 선로망 → 노선 자동 계산.
// 1) 마을을 뺀 선로 묶음(연결 요소)마다 노선 하나. 교차로 칸은 가로·세로가 서로 다른 노드라 묶음을 잇지 않는다.
// 2) 운행 경로: 출발 마을에서 깊이 우선으로 모든 선로를 돈다. 막다른 곳은 되돌아오고, 고리를 만나면 한 바퀴 돌아
//    갈림길로 돌아온다(되감기 없이 '점프'). 갈림길에서 어느 쪽을 먼저 갈지는 노선의 방향(direction)으로 정한다.
import { makeSegment } from '../model/geometry.js';
import { dirBetween } from '../core/util.js';
import { opposite } from '../world/world.js';

class Node {
  constructor(id, tile, dirs, city = null) { this.id = id; this.tile = tile; this.dirs = dirs; this.city = city; this.edges = []; }
  get isCity() { return !!this.city; }
}

export class RouteBuilder {
  constructor(world, network) { this.world = world; this.network = network; }

  // 그래프 만들기
  graph() {
    const nodes = new Map(), cityNodes = new Map();
    const trackNode = (t, d) => nodes.get(t.isCrossing ? `${t.key}:${d % 2}` : t.key);
    for (const t of this.world.tileList) {
      if (!t.hasTrack || !t.owned) continue;
      if (t.isCrossing) { nodes.set(`${t.key}:0`, new Node(`${t.key}:0`, t, [0, 2])); nodes.set(`${t.key}:1`, new Node(`${t.key}:1`, t, [1, 3])); }
      else nodes.set(t.key, new Node(t.key, t, t.dirs()));
    }
    const edgeSeen = new Set();
    for (const u of nodes.values()) {
      for (const d of u.dirs) {
        const n = this.world.neighbor(u.tile, d);
        if (!n) continue;
        if (n.isCity && n.owned) {
          const c = n.building;
          if (!cityNodes.has(c)) cityNodes.set(c, new Node('city:' + c.anchor.key, null, [], c));
          const cn = cityNodes.get(c), id = `${u.id}>${n.key}`;
          const e = { id, a: u, b: cn, tileA: u.tile, tileB: n, dirAB: d };
          u.edges.push(e); cn.edges.push(e);
          continue;
        }
        if (!n.hasLink(opposite(d)) || !n.owned) continue;
        const v = trackNode(n, d);
        if (!v) continue;
        const id = [u.id, v.id].sort().join('|');
        if (edgeSeen.has(id)) continue;
        edgeSeen.add(id);
        const e = { id, a: u, b: v, tileA: u.tile, tileB: n, dirAB: d };
        u.edges.push(e); v.edges.push(e);
      }
    }
    return { nodes, cityNodes };
  }

  // 마을 노드를 거치지 않는 선로 묶음 찾기
  components(graph) {
    const seen = new Set(), comps = [];
    for (const start of graph.nodes.values()) {
      if (seen.has(start)) continue;
      const comp = { nodes: [], cities: new Set() }, queue = [start];
      seen.add(start);
      while (queue.length) {
        const u = queue.shift(); comp.nodes.push(u);
        for (const e of u.edges) {
          const v = e.a === u ? e.b : e.a;
          if (v.isCity) { comp.cities.add(v); continue; }
          if (!seen.has(v)) { seen.add(v); queue.push(v); }
        }
      }
      comps.push(comp);
    }
    return comps;
  }

  // 결과: [{ city, tiles:Set<Tile>, nodes, cityNodes }]
  build(cityOrder) {
    const graph = this.graph();
    const out = [];
    for (const comp of this.components(graph)) {
      const tiles = new Set(comp.nodes.map(n => n.tile));
      if (!comp.cities.size) { out.push({ city: null, tiles, comp }); continue; }
      const origin = [...comp.cities].sort((x, y) => cityOrder.indexOf(x.city) - cityOrder.indexOf(y.city))[0];
      out.push({ city: origin.city, originNode: origin, tiles, comp, otherCities: [...comp.cities].filter(c => c !== origin).map(c => c.city) });
    }
    return out;
  }

  // 운행 경로 계산. direction: 1 또는 -1 (갈림길에서 오른쪽/왼쪽 중 먼저 갈 쪽)
  // 아직 안 지난 선로를 우선 따라가고, 갈 곳이 없으면 안 지난 선로가 남은 가장 가까운 곳으로(없으면 마을로) 최단 경로 이동.
  // → 모든 선로를 빠짐없이 지나고, 고리는 한 바퀴 돌아 나오며, 막다른 길에서만 되돌아온다.
  trip(spec, direction = 1) {
    const inComp = new Set(spec.comp.nodes);
    for (const c of spec.comp.cities) inComp.add(c);
    const other = (e, u) => (e.a === u ? e.b : e.a);
    const edgesOf = u => u.edges.filter(e => inComp.has(other(e, u)));
    const tileOn = (e, u) => (e.a === u ? e.tileA : e.tileB);
    const travelDir = (e, from) => (e.a === from ? e.dirAB : opposite(e.dirAB));
    const allEdges = new Set();
    for (const u of inComp) for (const e of edgesOf(u)) allEdges.add(e);
    const unused = new Set(allEdges), positions = [];

    const pref = direction === 1 ? { 1: 0, 0: 1, 3: 2, 2: 3 } : { 3: 0, 0: 1, 1: 2, 2: 3 };
    const rank = (u, e, inDir) => (u.isCity || inDir === null) ? tileOn(e, other(e, u)).key : pref[(travelDir(e, u) - inDir + 4) % 4];
    const pick = (u, inDir) => {
      const es = edgesOf(u).filter(e => unused.has(e));
      es.sort((x, y) => { const a = rank(u, x, inDir), b = rank(u, y, inDir); return (a < b ? -1 : a > b ? 1 : 0) * (u.isCity ? direction : 1); });
      return es[0] || null;
    };
    const move = (e, from) => {
      const to = other(e, from);
      if (from.isCity) positions.push({ tile: tileOn(e, from), city: true });
      positions.push({ tile: tileOn(e, to), city: to.isCity });
      unused.delete(e);
      return to;
    };
    // u에서 조건을 만족하는 가장 가까운 노드까지의 간선 목록 (마을은 지나가지 않음, 목적지일 때만)
    const shortest = (u, isGoal) => {
      const prev = new Map([[u, null]]), queue = [u];
      while (queue.length) {
        const x = queue.shift();
        if (x !== u && isGoal(x)) { const path = []; for (let y = x; prev.get(y); y = other(prev.get(y), y)) path.unshift(prev.get(y)); return path; }
        if (x.isCity && x !== u) continue;
        for (const e of edgesOf(x)) { const y = other(e, x); if (!prev.has(y)) { prev.set(y, e); queue.push(y); } }
      }
      return null;
    };

    let cur = spec.originNode, inDir = null;
    for (let guard = 0; guard < 4000; guard++) {
      const e = pick(cur, inDir);
      if (e) { const from = cur; cur = move(e, from); inDir = travelDir(e, from); continue; }
      const done = unused.size === 0;
      const path = shortest(cur, done ? (x => x === spec.originNode) : (x => edgesOf(x).some(f => unused.has(f))));
      if (!path) break;
      for (const f of path) { const from = cur; cur = other(f, from); if (from.isCity) positions.push({ tile: tileOn(f, from), city: true }); positions.push({ tile: tileOn(f, cur), city: cur.isCity }); inDir = travelDir(f, from); }
      if (done) break;
    }
    const nodeCount = inComp.size;
    return { ...this.segments(positions), uncovered: unused.size, hasCycle: allEdges.size >= nodeCount };
  }

  // 위치 목록 → 칸별 선로 구간 (되돌아가는 칸은 반쪽 구간 두 개)
  segments(positions) {
    const tiles = [], segs = [];
    positions.forEach((p, k) => {
      const prev = positions[k - 1], next = positions[k + 1];
      if (p.city) {
        if (prev && !prev.city) { tiles.push(p.tile); segs.push(makeSegment(p.tile, dirBetween(prev.tile, p.tile), null)); }
        else if (next && !next.city) { tiles.push(p.tile); segs.push(makeSegment(p.tile, null, dirBetween(p.tile, next.tile))); }
        return;
      }
      const pd = dirBetween(prev.tile, p.tile), nd = dirBetween(p.tile, next.tile);
      if (prev.tile === next.tile) {
        tiles.push(p.tile, p.tile);
        segs.push(makeSegment(p.tile, pd, null), makeSegment(p.tile, null, nd));
      } else { tiles.push(p.tile); segs.push(makeSegment(p.tile, pd, nd)); }
    });
    return { tiles, segs, length: tiles.length };
  }
}
