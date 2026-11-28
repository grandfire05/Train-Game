// 건설 카드용 건물 미리보기 그림. 게임 지도와 같은 BuildingArt로 한 번 그려 이미지 주소로 만들어 둔다.
import { BUILDINGS, extentOf } from '../core/config.js';
import { iso } from './camera.js';
import { Pen } from './pen.js';
import { BuildingArt } from './buildingArt.js';

export function buildingThumbnails(types, px = 76) {
  const out = {};
  for (const type of types) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = px;
    const ctx = canvas.getContext('2d'), pen = new Pen(ctx), ext = extentOf(BUILDINGS[type]), size = Math.max(...ext);
    const fake = { i: 0, j: 0, hasTrack: false };
    const [cx, cy] = iso(ext[0] / 2, ext[1] / 2), scale = px / (78 * size);
    ctx.translate(px / 2, px * 0.72); ctx.scale(scale, scale); ctx.translate(-cx, -cy);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    pen.poly(pen.diamond(0, 0, ext[0], ext[1]), '#8A9A6A', 1.4);
    const kind = BUILDINGS[type].kind;
    new BuildingArt(pen).draw({ type, anchor: fake, axis: 'i', extent: ext, throughTrack: kind === 'processor', facing: kind === 'producer' ? 0 : null }, 0);
    out[type] = canvas.toDataURL();
  }
  return out;
}
