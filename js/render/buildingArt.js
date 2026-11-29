// 건물 그림 (v6.9 분리): 종류별 디자인은 render/buildings/ 에 역할별로, 이 파일은 고르고 그리는 것만.
// 찾는 순서: 직접 그린 디자인(DESIGNS) → 데이터로 그리는 공장(WORKS) → 건물 정의의 art 별칭
import { BUILDINGS } from '../core/config.js';
import { townVariant } from './townArt.js';
import { WORKS, drawWorks } from './worksArt.js';
import { LocalFrame } from './buildings/frame.js';
import { PRODUCER_DESIGNS } from './buildings/producers.js';
import { PROCESSOR_DESIGNS } from './buildings/processors.js';
import { HUB_DESIGNS } from './buildings/hubs.js';

const DESIGNS = { ...PRODUCER_DESIGNS, ...PROCESSOR_DESIGNS, ...HUB_DESIGNS };

export class BuildingArt {
  constructor(pen) { this.pen = pen; }
  // subject: { type, anchor, axis, size, throughTrack } — 실제 건물이든 미리보기든 같은 형태
  draw(subject, time) {
    const ext = subject.extent || [subject.size || 1, subject.size || 1];
    const F = new LocalFrame(this.pen, subject.anchor, ext, subject.axis || 'i', subject.throughTrack, subject.facing);
    const t = DESIGNS[subject.type] || WORKS[subject.type] ? subject.type : (BUILDINGS[subject.type] && BUILDINGS[subject.type].art) || subject.type;
    if (DESIGNS[t]) DESIGNS[t](F, this.pen, subject, time);
    else if (WORKS[t]) drawWorks(t, F, this.pen, subject, time);
  }
  static subjectOf(b) {
    return { type: b.type, anchor: b.anchor, axis: b.kind === 'city' ? townVariant(b).axis : b.axis, extent: b.extent, throughTrack: b.anchor.hasTrack, building: b,
      facing: b.kind === 'producer' ? b.facing ?? null : null };
  }
}

