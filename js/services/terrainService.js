// 예전 지형 정리(v6.7 폐지)로 평지가 된 칸을 저장에서 되살리기만 한다 (v6.9: 정리 기능 코드 삭제).
// 지형은 시드로 다시 만들기 때문에 정리한 칸 좌표만 따로 저장한다.
import { tileKey } from '../core/util.js';

export class TerrainService {
  constructor({ world }) { this.world = world; this.cleared = new Set(); }

  serialize() { return [...this.cleared].map(k => k.split(',').map(Number)); }
  restore(list) {
    for (const [i, j] of list || []) {
      const t = this.world.tileAt(i, j);
      if (t && !t.resource) { t.ground = 'land'; t.surface = 0; this.cleared.add(tileKey(i, j)); }
    }
  }
}
