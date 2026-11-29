// 시드 기반 맵 생성. 같은 시드·같은 구역·같은 테마면 항상 같은 땅 (저장 데이터는 구역별 테마만 저장).
// 9×9 영토를 3×3씩 묶은 구역 9개. 가운데 숲은 처음부터, 나머지 8개는 플레이어가 방향과 테마를 골라 개척한다.
// 테마의 생성 규칙(THEME_RULES)으로 지형·자원을 깐다.
// 새 테마는 THEMES 데이터 + THEME_RULES 함수 하나만 추가하면 된다 (OCP).
import { World, Territory, Tile } from './world.js';
import { MAP, THEMES, START_TERRITORY, RESOURCES, themeFor } from '../core/config.js';
import { createRng } from '../core/util.js';

const START_TOWN = { name: '강변마을', demand: { machine: 2, iron: 1.3, canned: 1.3, locomotive: 1.5 } };

// 부드러운 값 노이즈 (0~1): 격자점마다 난수, 사이를 부드럽게 보간
class ValueNoise {
  constructor(rng, size, scale) {
    this.scale = scale; this.n = Math.ceil(size / scale) + 2;
    this.grid = Array.from({ length: this.n * this.n }, () => rng());
  }
  at(i, j) {
    const x = i / this.scale, y = j / this.scale, x0 = Math.floor(x), y0 = Math.floor(y);
    const fx = x - x0, fy = y - y0, s = v => v * v * (3 - 2 * v), g = (a, b) => this.grid[b * this.n + a];
    const top = g(x0, y0) + (g(x0 + 1, y0) - g(x0, y0)) * s(fx);
    const bot = g(x0, y0 + 1) + (g(x0 + 1, y0 + 1) - g(x0, y0 + 1)) * s(fx);
    return top + (bot - top) * s(fy);
  }
}

// 테마별 지형 규칙. f = { n1: 장애물 노이즈, n2: 무리 노이즈, n3: 큰 지형 노이즈, edge: 맵 바깥까지 거리 }
const THEME_RULES = {
  forest(t, f, th) { if (f.n1 > th.gen.obstacle) t.ground = 'dense'; },
  farm(t, f, th) {
    if (f.n1 > th.gen.obstacle) t.ground = 'dense';
    else if (f.n2 > 0.55) t.surface = 2; // 밭 무늬
  },
  // 광산·화산: 바위산, 큰 노이즈가 높은 곳은 용암
  highland(t, f, th) { if (f.n1 > th.gen.obstacle) t.ground = f.n3 > 0.6 ? 'lava' : 'rock'; },
  // 유전: 검은 타르 웅덩이 + 띄엄띄엄 낮은 바위 언덕
  oilfield(t, f, th) {
    if (f.n1 > th.gen.obstacle) t.ground = 'tar';
    else if (f.n2 > 0.9) t.ground = 'rock';
  },
  // 바다: 맵 바깥 가장자리 쪽이 바다, 그 안쪽 띠는 모래사장
  coast(t, f) {
    const d = f.edge + f.n3 * 8;
    if (d < 6) t.ground = 'water';
    else if (d < 9) t.surface = 1;
    else if (f.n2 > 0.86 && d > 12) t.ground = 'water';  // 안쪽 호수·늪
    else if (f.n1 > 0.84) t.ground = 'dense';
  },
  desert(t, f, th) {
    if (f.n2 > 0.9) t.ground = 'water';           // 오아시스
    else if (f.n1 > th.gen.obstacle) t.ground = f.n3 > 0.48 ? 'tar' : 'dune'; // 유전 쪽은 타르
  },
  snow(t, f, th) {
    if (f.n1 > th.gen.obstacle) t.ground = 'rock';
    else if (f.n3 > 0.9) t.ground = 'water';      // 언 호수
    else if (f.n2 > 0.88) t.ground = 'dense';     // 눈 덮인 침엽수
  },
  marsh(t, f, th) {
    if (f.n1 > th.gen.obstacle) t.ground = 'water';
    else if (f.n2 > 0.92) t.ground = 'dense';
  },
  volcano(t, f, th) {
    if (f.n1 > th.gen.obstacle) t.ground = 'lava';
    else if (f.n1 > th.gen.obstacle - 0.05) t.ground = 'rock';
  },
};

export class MapGenerator {
  constructor(buildingFactory, registry, seed = MAP.SEED) {
    this.factory = buildingFactory;
    this.registry = registry;
    this.seed = seed;
  }

  isStart(T) { return T.ti === START_TERRITORY.ti && T.tj === START_TERRITORY.tj; }
  // 구역마다 따로 정한 난수: 같은 시드·같은 자리·같은 테마면 언제 개척해도 같은 땅이 나온다
  blockRng(bi, bj, theme) {
    let h = this.seed * 7919 + bi * 131 + bj * 977;
    for (const ch of theme) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return createRng(h);
  }

  // 빈 맵 + 가운데 숲 구역만. 나머지 구역은 플레이어가 방향과 테마를 고를 때 exploreBlock으로 만든다.
  generate() {
    const N = MAP.TERRITORIES, S = MAP.TERRITORY_SIZE;
    const world = new World(N, S);
    world.stride = MAP.CONTINENT_STRIDE;
    for (let tj = 0; tj < N; tj++) for (let ti = 0; ti < N; ti++) {
      const T = new Territory(world.territories.length, ti, tj, null);
      T.owned = this.isStart(T);
      world.addTerritory(T);
      for (let lj = 0; lj < S; lj++) for (let li = 0; li < S; li++) world.addTile(new Tile(ti * S + li, tj * S + lj, T));
    }
    const c = Math.floor(N / 6);
    this.exploreBlock(world, c, c, 'forest');
    return world;
  }

  // v6.4 새 대륙: 영토 9×9를 오른쪽 바다 건너에 만들고, 가운데 구역(시대마다 정한 테마)과 가운데 영토 하나를 준다
  addContinent(world, n, centerTheme, name) {
    const N = MAP.TERRITORIES, S = MAP.TERRITORY_SIZE, ox = (n - 1) * world.stride;
    if (world.territories.some(T => T.ti >= ox && T.ti < ox + N)) return null;
    for (let tj = 0; tj < N; tj++) for (let ti = ox; ti < ox + N; ti++) {
      const T = new Territory(world.territories.length, ti, tj, null);
      world.addTerritory(T);
      for (let lj = 0; lj < S; lj++) for (let li = 0; li < S; li++) world.addTile(new Tile(ti * S + li, tj * S + lj, T));
    }
    world.continents = Math.max(world.continents, n);
    const b0 = ox / 3 + 1;
    this.exploreBlock(world, b0, 1, centerTheme);
    const start = world.territories.find(T => T.ti === ox + 4 && T.tj === 4);
    start.owned = true;
    if (!this.registry.cities().some(c => c.anchor.territory === start)) {
      const th = THEMES[centerTheme];
      this.placeTown(world, this.clearArea(world, start), { name: `${name} 역`, demand: { ...th.towns[0].demand } });
    }
    return start;
  }

  // 구역 하나 개척: 테마를 정하고 지형·자원·마을을 깐다
  exploreBlock(world, bi, bj, theme) {
    const block = world.blockTerritories(bi, bj);
    for (const T of block) T.type = theme;
    this.rng = this.blockRng(bi, bj, theme);
    const tiles = block.flatMap(T => T.tiles);
    this.terrain(world, tiles);
    if (block.some(T => this.isStart(T))) this.startTerritory(world);
    return this.towns(world, block, theme);
  }

  // 지형 + 자원 (시작 영토는 튜토리얼용으로 따로 만든다)
  terrain(world, tiles) {
    const size = world.size;
    const n1 = new ValueNoise(this.rng, size, 2.6), n2 = new ValueNoise(this.rng, size, 3.4), n3 = new ValueNoise(this.rng, size, 7);
    for (const t of tiles) {
      const T = t.territory;
      if (this.isStart(T)) continue;
      const th = THEMES[T.type];
      const f = { n1: n1.at(t.i, t.j), n2: n2.at(t.i, t.j), n3: n3.at(t.i, t.j), edge: this.edgeDistance(world, t) };
      THEME_RULES[T.type](t, f, th);
    }
    // 자원: 테마별 확률. 물고기는 물 위, 나머지는 빈 땅
    for (const t of tiles) {
      if (this.isStart(t.territory)) continue;
      const res = themeFor(t.territory.type, world.continentOf(t.territory)).gen.resources;
      for (const [k, p] of Object.entries(res)) {
        const onWater = !!RESOURCES[k].onWater;
        if ((onWater ? t.ground === 'water' : t.isLand) && !t.resource && this.rng() < p) { t.resource = k; break; }
      }
    }
  }

  // 그 칸의 구역이 맵 가장자리에 닿아 있다면 그 가장자리까지 거리 (바다 생성용)
  edgeDistance(world, t) {
    const S = world.territorySize, ox = (world.continentOf(t.territory) - 1) * world.stride * S, N = MAP.TERRITORIES * S - 1, S3 = S * 3, last = 2;
    t = { i: t.i - ox, j: t.j }; const bi = Math.floor(t.i / S3), bj = Math.floor(t.j / S3);
    const ds = [];
    if (bi === 0) ds.push(t.i);
    if (bj === 0) ds.push(t.j);
    if (bi === last) ds.push(N - t.i);
    if (bj === last) ds.push(N - t.j);
    return ds.length ? Math.min(...ds) : 99;
  }

  // 시작 영토: 튜토리얼 좌표(TUTORIAL)와 맞춘 고정 배치
  startTerritory(world) {
    const T = world.territories.find(x => this.isStart(x));
    const at = (li, lj) => world.territoryLocal(T, li, lj);
    this.placeTown(world, at(0, 2), START_TOWN);
    at(7, 3).resource = 'ore'; at(4, 0).resource = 'ore';
    at(6, 7).resource = 'wood'; at(7, 6).resource = 'wood';
    for (const [a, b] of [[0, 6], [0, 7], [1, 7], [3, 6], [7, 0]]) at(a, b).ground = 'dense';
  }

  // 구역마다 마을: 테마의 마을 목록에서 정한 수만큼, 구역 안 서로 다른 영토에
  towns(world, blockTerritories, theme) {
    const th = themeFor(theme, world.continentOf(blockTerritories[0])), made0 = [];
    const block = blockTerritories.filter(T => !this.isStart(T));
    const count = th.townsPerBlock || th.towns.length;
    const order = this.shuffle(block);
    let made = 0;
    // 1차: 빈 2×2 땅이 있는 영토에만. 2차(부족할 때): 땅이 많은 영토의 가운데를 비워서 (바다 한가운데 섬 마을 방지)
    for (const T of order) {
      if (made >= count) break;
      const anchor = this.pickArea(world, T);
      if (anchor) { made0.push(this.placeTown(world, anchor, th.towns[made % th.towns.length])); made++; T.hasTown = true; }
    }
    for (const T of order) {
      if (made >= count) break;
      if (T.hasTown || T.tiles.filter(t => t.isLand).length < T.tiles.length * 0.6) continue;
      made0.push(this.placeTown(world, this.clearArea(world, T), th.towns[made % th.towns.length])); made++; T.hasTown = true;
    }
    return made0;
  }

  shuffle(list) {
    const a = [...list];
    for (let k = a.length - 1; k > 0; k--) { const r = Math.floor(this.rng() * (k + 1)); [a[k], a[r]] = [a[r], a[k]]; }
    return a;
  }

  isFree(t) { return t && t.isLand && !t.resource && !t.building; }

  pickArea(world, T) {
    const S = world.territorySize;
    const ok = T.tiles.filter(t => {
      const li = t.i - T.ti * S, lj = t.j - T.tj * S;
      if (li < 1 || lj < 1 || li > S - 3 || lj > S - 3) return false;
      return [[0, 0], [1, 0], [0, 1], [1, 1]].every(([a, b]) => this.isFree(world.tileAt(t.i + a, t.j + b)));
    });
    return ok[Math.floor(this.rng() * ok.length)] || null;
  }

  // 빈 2×2가 없으면 영토 가운데를 비워서 마을 자리를 만든다
  clearArea(world, T) {
    const S = world.territorySize, anchor = world.territoryLocal(T, 3, 3);
    for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const t = world.tileAt(anchor.i + a, anchor.j + b); t.ground = 'land'; t.resource = null; }
    return anchor;
  }

  placeTown(world, anchor, profile) {
    const tiles = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => world.tileAt(anchor.i + a, anchor.j + b));
    for (const t of tiles) { t.ground = 'land'; t.resource = null; t.surface = 0; }
    return this.registry.add(this.factory.create('city', tiles, profile));
  }
}
