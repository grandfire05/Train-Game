// v7.7 연구 지도 배치 (DOM 없음 — 테스트에서 바로 불러 씀).
// 1) 분야마다 부채꼴 구역 → 그 안에서 나무 모양으로 바깥으로 뻗음 (부모가 하나인 칸만)
// 2) 부모가 둘 이상인 칸(합류 칸)은 나무에서 빼고, 후보 자리 중 선이 덜 겹치는 곳에 놓음
// 3) 형제 순서를 하나씩 바꿔 보며 겹침이 줄면 유지 (국소 탐색) → 선이 서로 가로지르지 않게
// 칸마다 이름 해시로 반지름·각도를 조금씩 흔들되(순서가 바뀌지 않는 범위), 매번 같은 모양.
export const GROUP_ORDER = ['transport', 'production', 'craft', 'pioneer', 'steel', 'chem', 'elec', 'mach', 'cont'];
export const hash = s => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return ((h >>> 0) % 10000) / 10000; };

// 선 목록: [부모 id 또는 null(본사), 자식 id, 'req' | 'any']
export function researchEdges(skills) {
  const out = [];
  for (const s of skills) {
    const req = s.req || [], any = s.any || [];
    if (!req.length && !any.length) out.push([null, s.id, 'req']);
    for (const p of req) out.push([p, s.id, 'req']);
    for (const p of any) out.push([p, s.id, 'any']);
  }
  return out;
}

const segCross = (a, b, c, d) => {
  const o = (p, q, r) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
  return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
};
const segDist = (A, B, C) => { const dx = B.x - A.x, dy = B.y - A.y, L = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((C.x - A.x) * dx + (C.y - A.y) * dy) / L)); return Math.hypot(A.x + dx * t - C.x, A.y + dy * t - C.y); };

// 검사: 선끼리 가로지름('x') + 선이 다른 칸 위를 지나감('o') + 칸끼리 겹침('n')
export function crossings(pos, edges, rNode = 30) {
  const P = id => id ? pos[id] : { x: 0, y: 0 };
  const list = [];
  for (let i = 0; i < edges.length; i++) for (let j = i + 1; j < edges.length; j++) {
    const [a1, b1] = edges[i], [a2, b2] = edges[j];
    if (a1 === a2 || a1 === b2 || b1 === a2 || b1 === b2) continue;
    if (segCross(P(a1), P(b1), P(a2), P(b2))) list.push(['x', edges[i], edges[j]]);
  }
  const ids = Object.keys(pos);
  for (const e of edges) for (const id of ids) {
    if (id === e[0] || id === e[1]) continue;
    if (segDist(P(e[0]), P(e[1]), pos[id]) < rNode + 6) list.push(['o', e, id]);
  }
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) if (Math.hypot(pos[ids[i]].x - pos[ids[j]].x, pos[ids[i]].y - pos[ids[j]].y) < rNode * 2 + 30) list.push(['n', ids[i], ids[j]]);
  return list;
}

export function researchLayout(skills, prereqs) {
  const merge = new Set(skills.filter(s => prereqs(s).length > 1).map(s => s.id));
  const tree = skills.filter(s => !merge.has(s.id));
  const parentOf = s => prereqs(s)[0] || null;
  const groups = GROUP_ORDER.filter(g => tree.some(s => s.group === g));
  // 순서 표: 부모 id(또는 '#분야') → 자식 id 순서
  const order = {};
  for (const g of groups) order['#' + g] = tree.filter(s => s.group === g && !parentOf(s)).map(s => s.id);
  for (const s of tree) if (parentOf(s)) (order[parentOf(s)] ||= []).push(s.id);
  const leaves = id => { const k = order[id] || []; return k.length ? k.reduce((n, c) => n + leaves(c), 0) : 1; };
  const total = groups.reduce((n, g) => n + order['#' + g].reduce((m, r) => m + leaves(r), 0), 0);
  const nRoots = groups.reduce((n, g) => n + order['#' + g].length, 0);
  const step = Math.PI * 2 / (total + merge.size * 0.6);
  // 고리 반지름은 단계마다 따로: 그 단계 이웃 칸 사이 각도가 좁을수록 바깥으로 (호 길이 ≥ 105)
  const ring = 150, base = Math.max(210, nRoots * 120 / (Math.PI * 2));
  const edges = researchEdges(skills);

  const build = () => {
    const pos = {}, ang = {}, dep = {};
    let a = -Math.PI / 2 - step * (order['#transport'] || []).reduce((m, r) => m + leaves(r), 0) / 2;
    const place = (id, depth) => {
      const k = order[id] || [];
      let t;
      if (!k.length) { t = a + step / 2; a += step; }
      else { const as = k.map(c => place(c, depth + 1)); t = (Math.min(...as) + Math.max(...as)) / 2; }
      ang[id] = t + (hash(id) - 0.5) * step * 0.4; dep[id] = depth;
      return t;
    };
    for (const g of groups) { for (const r of order['#' + g]) place(r, 1); a += step * 0.6; } // 분야 사이 틈
    const maxD = Math.max(...Object.values(dep)), Rd = [0];
    for (let d = 1; d <= maxD; d++) {
      const as = Object.keys(dep).filter(id => dep[id] === d).map(id => ang[id]).sort((x, y) => x - y);
      let gap = Math.PI * 2; for (let i = 0; i < as.length; i++) gap = Math.min(gap, ((as[(i + 1) % as.length] - as[i]) + Math.PI * 2) % (Math.PI * 2) || Math.PI * 2);
      Rd[d] = Math.max(d === 1 ? base : Rd[d - 1] + ring, 105 / Math.max(gap, 0.01));
    }
    for (const id of Object.keys(dep)) { const r = Rd[dep[id]] * (0.95 + hash(id + '#') * 0.1); pos[id] = { x: Math.cos(ang[id]) * r, y: Math.sin(ang[id]) * r }; }
    // 합류 칸: 부모들이 놓인 뒤(부모 중 합류 칸이 있으면 그 다음) 후보 자리 중 가장 깔끔한 곳
    const pending = skills.filter(s => merge.has(s.id));
    for (let guard = 0; pending.length && guard < 20; guard++) {
      for (let i = 0; i < pending.length; i++) {
        const s = pending[i], ps = prereqs(s);
        if (!ps.every(p => pos[p])) continue;
        pending.splice(i--, 1);
        let as = ps.map(p => Math.atan2(pos[p].y, pos[p].x)), base = as[0];
        as = as.map(x => { let d = x - base; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return base + d; });
        const lo = Math.min(...as) - step * 1.5, hi = Math.max(...as) + step * 1.5, rMax = Math.max(...ps.map(p => Math.hypot(pos[p].x, pos[p].y)));
        let best = null;
        const myEdges = edges.filter(e => e[1] === s.id), others = edges.filter(e => e[1] !== s.id && pos[e[1]] && (!e[0] || pos[e[0]]));
        for (let ai = 0; ai <= 28; ai++) for (let ri = 0; ri <= 6; ri++) {
          const t = lo + (hi - lo) * ai / 28, r = rMax + ring * (0.55 + ri * 0.3), c = { x: Math.cos(t) * r, y: Math.sin(t) * r };
          let bad = 0;
          for (const id in pos) { const d = Math.hypot(pos[id].x - c.x, pos[id].y - c.y); if (d < 95) bad += 50; }
          for (const [p] of myEdges) {
            const A = pos[p];
            for (const e of others) { if (e[0] === p || e[1] === p) continue; const E0 = e[0] ? pos[e[0]] : { x: 0, y: 0 }; if (segCross(A, c, E0, pos[e[1]])) bad += 10; }
            for (const id in pos) if (id !== p && segDist(A, c, pos[id]) < 38) bad += 10;
          }
          for (const e of others) { const E0 = e[0] ? pos[e[0]] : { x: 0, y: 0 }; if (segDist(E0, pos[e[1]], c) < 38) bad += 10; }
          bad += myEdges.reduce((n, [p]) => n + Math.hypot(pos[p].x - c.x, pos[p].y - c.y), 0) / 1000;
          if (!best || bad < best.bad) best = { bad, c };
        }
        pos[s.id] = best.c;
      }
    }
    return pos;
  };
  const score = pos => crossings(pos, edges).length;
  let pos = build(), cur = score(pos);
  // 국소 탐색: 형제(같은 부모·같은 분야 뿌리) 두 개씩 자리를 바꿔 보고 나아지면 유지
  for (let sweep = 0; sweep < 6 && cur > 0; sweep++) {
    let improved = false;
    for (const key of Object.keys(order)) {
      const list = order[key];
      for (let i = 0; i + 1 < list.length; i++) for (let j = i + 1; j < list.length; j++) {
        [list[i], list[j]] = [list[j], list[i]];
        const p2 = build(), s2 = score(p2);
        if (s2 < cur) { cur = s2; pos = p2; improved = true; } else [list[i], list[j]] = [list[j], list[i]];
      }
    }
    if (!improved) break;
  }
  return pos;
}

// 연구 구성 서명: id·분야·앞 칸이 같으면 같은 배치 (미리 계산한 위치를 써도 되는지)
export function researchSig(skills, prereqs) {
  const str = skills.map(s => `${s.id}:${s.group}:${(s.req || []).join('+')}|${(s.any || []).join('/')}`).join(';');
  let h = 0; for (const ch of str) h = (Math.imul(h, 31) + ch.charCodeAt(0)) | 0;
  return (h >>> 0).toString(36) + skills.length;
}
