// 거점 그림: 항구 · 저장소 · 마을
import { PALETTE } from '../../core/config.js';
import { D4, shade } from '../../core/util.js';
import { iso } from '../camera.js';
import { drawTown, townVariant, winV } from '../townArt.js';

export const HUB_DESIGNS = {
  // v6.5 항구: 나무 부두 + 파란 지붕 창고 + 기중기
  port(F, pen, subject) {
    F.parts([
      [0.5, 0.3, () => { F.box(0.04, 0.6, 0.1, 0.6, 0, 16, '#7A8A96', '#A8B6C0'); F.roof(0.02, 0.62, 0.06, 0.64, 16, 10, '#3E5A70', '#7A8A96'); }],
      [0.5, 0.8, () => F.box(0.02, 0.98, 0.62, 0.98, 0, 4, '#8A6648', '#B08A62')],
      [0.8, 0.5, () => { F.box(0.76, 0.82, 0.4, 0.46, 0, 34, '#4A4038', '#6A5A4A'); pen.line(F.P(0.79, 0.43, 34), F.P(0.95, 0.85, 26), 2, '#4A4038'); pen.line(F.P(0.95, 0.85, 26), F.P(0.95, 0.85, 10), 1, '#2E241D'); }],
    ]);
  },

  // 저장소: 2칸 길이의 벽돌 창고 + 하역장 + 쌓인 상자(보관량에 따라)
  depot(F, pen, subject) {
    const b = subject.building, fill = b ? b.total / b.capacity() : 0.4;
    const BRICK = '#9A5E48', ROOF = '#5E6E7E';
    F.parts([
      [0.5, 0.3, () => {
        F.box(0.04, 0.96, 0.08, 0.62, 0, 20, BRICK, '#B07058');
        // 큰 문들 (보이는 앞면 v=0.62)
        for (const u0 of [0.12, 0.4, 0.68]) {
          const u1 = u0 + 0.2;
          pen.poly([F.P(u0, 0.62, 0), F.P(u1, 0.62, 0), F.P(u1, 0.62, 13), F.P(u0, 0.62, 13)], '#4E3A2C', 1.3);
          pen.line(F.P(u0, 0.62, 0), F.P(u1, 0.62, 13), 1, 'rgba(228,214,184,.5)');
          pen.line(F.P(u1, 0.62, 0), F.P(u0, 0.62, 13), 1, 'rgba(228,214,184,.5)');
        }
        F.roof(0.01, 0.99, 0.04, 0.66, 20, 12, ROOF, '#B07058');
        // 간판
        const p = F.P(0.5, 0.62, 17);
        pen.poly([[p[0] - 13, p[1] - 4], [p[0] + 13, p[1] - 4], [p[0] + 13, p[1] + 3], [p[0] - 13, p[1] + 3]], '#E4D6B8', 1.2);
      }],
      // 하역장(나무 데크)
      [0.5, 0.8, () => F.box(0.04, 0.96, 0.62, 0.96, 0, 4, '#8A6648', '#B08A62')],
      // 상자 더미 (보관량만큼)
      ...[[0.14, 0.8], [0.3, 0.84], [0.5, 0.8], [0.7, 0.84], [0.86, 0.8]].slice(0, Math.max(1, Math.ceil(fill * 5))).map(([u, v], k) => [u, v + 0.01, () => {
        F.box(u - 0.06, u + 0.06, v - 0.07, v + 0.07, 4, 11, k % 2 ? '#C9A26A' : '#A88454', '#D8B880');
        if (fill > 0.6) F.box(u - 0.05, u + 0.05, v - 0.06, v + 0.06, 11, 17, '#B8935E', '#D8B880');
      }]),
    ]);
  },

  // v7.6 컨테이너 터미널: 색색 컨테이너 더미 + 갠트리 크레인 (보관량만큼 쌓임)
  terminal(F, pen, subject) {
    const b = subject.building, fill = b ? b.total / b.capacity() : 0.5, COL = ['#C8503E', '#3E6E9A', '#5E8A4E', '#D8A030', '#8A5A9A'];
    const stacks = [[0.14, 0.3], [0.32, 0.3], [0.5, 0.3], [0.68, 0.3], [0.86, 0.3], [0.14, 0.52], [0.32, 0.52], [0.5, 0.52], [0.68, 0.52], [0.86, 0.52]];
    const n = Math.max(2, Math.ceil(fill * stacks.length));
    F.parts([
      [0.5, 0.2, () => F.box(0.02, 0.98, 0.12, 0.7, 0, 1, '#8A8A86', '#A8A8A2')],
      ...stacks.slice(0, n).map(([u, v], k) => [u, v + 0.02, () => {
        const c = COL[k % COL.length], h = k % 3 === 0 ? 2 : 1;
        for (let z = 0; z < h; z++) F.box(u - 0.08, u + 0.08, v - 0.09, v + 0.09, 1 + z * 7, 8 + z * 7, c, shade(c, 0.2));
      }]),
      [0.5, 0.85, () => {
        for (const u of [0.06, 0.94]) F.box(u - 0.02, u + 0.02, 0.76, 0.8, 0, 30, '#E0A830', '#F0C050');
        F.box(0.04, 0.96, 0.76, 0.8, 30, 34, '#E0A830', '#F0C050');
        F.box(0.44, 0.56, 0.74, 0.82, 34, 38, '#3A3634', '#5A5654');
      }],
    ]);
  },

  // v7.9 대형 시설 — 레벨이 오르면 지붕 위 깃발 수가 늘어남
  yard(F, pen, subject) { HUB_DESIGNS.facility(F, pen, subject, { wall: '#8A6E52', roof: '#4E3E30', h: 10, rails: true }); },
  workshop2(F, pen, subject) { HUB_DESIGNS.facility(F, pen, subject, { wall: '#7A8696', roof: '#3E4650', h: 22, saw: true, chimney: true }); },
  market(F, pen, subject) { HUB_DESIGNS.facility(F, pen, subject, { wall: '#D8C49A', roof: '#A8402E', h: 18, dome: true }); },
  powerplant(F, pen, subject) { HUB_DESIGNS.facility(F, pen, subject, { wall: '#8A8478', roof: '#4E4A46', h: 20, towers: true }); },
  hub2(F, pen, subject) { HUB_DESIGNS.facility(F, pen, subject, { wall: '#3E6E8A', roof: '#26404E', h: 26, glass: true }); },
  facility(F, pen, subject, s) {
    const b = subject.building, tier = b ? b.tier : 1;
    F.parts([
      [0.5, 0.3, () => {
        if (s.rails) { for (const v of [0.2, 0.45, 0.7]) F.box(0.02, 0.98, v, v + 0.06, 0, 1, '#5A4A3E', '#8A7A6A'); F.box(0.62, 0.96, 0.08, 0.5, 0, s.h, s.wall, shade(s.wall, 0.15)); F.roof(0.6, 0.98, 0.04, 0.54, s.h, 8, s.roof, s.wall); return; }
        F.box(0.04, 0.96, 0.08, 0.66, 0, s.h, s.wall, shade(s.wall, 0.15));
        if (s.glass) for (let z = 4; z < s.h - 2; z += 6) F.box(0.06, 0.94, 0.66, 0.67, z, z + 3, '#A8D0E0', '#C8E4EE');
        if (s.dome) { F.roof(0.02, 0.98, 0.04, 0.7, s.h, 8, s.roof, s.wall); F.box(0.4, 0.6, 0.28, 0.48, s.h + 8, s.h + 16, '#C8B48A', '#E0CCA0'); }
        else F.box(0.02, 0.98, 0.04, 0.7, s.h, s.h + 3, s.roof, shade(s.roof, 0.2));
        if (s.saw) for (const u of [0.12, 0.37, 0.62]) F.box(u, u + 0.2, 0.08, 0.66, s.h + 3, s.h + 9, s.roof, shade(s.roof, 0.25));
        if (s.chimney) F.box(0.84, 0.92, 0.16, 0.24, s.h, s.h + 18, '#3A3836', '#2F2D33');
        if (s.towers) for (const u of [0.18, 0.78]) F.box(u - 0.08, u + 0.08, 0.72, 0.9, 0, s.h + 14, '#B8B2A8', '#D8D2C8');
      }],
      // 레벨 깃발
      ...Array.from({ length: Math.min(tier, 8) }, (_, k) => [0.1 + k * 0.1, 0.05, () => { const p = F.P(0.1 + k * 0.1, 0.06, s.h + 4); pen.line(p, [p[0], p[1] - 12], 1.5, '#4A4038'); pen.poly([[p[0], p[1] - 12], [p[0] + 7, p[1] - 9], [p[0], p[1] - 6]], '#D6B25E', 1); }]),
    ]);
  },

  // 마을: 테마별 양식 + 이름에 따른 변형 (townArt.js)
  city(F, pen, subject, time) { drawTown(F, pen, subject.building, time); },

};
