// 시드 기반 맵 생성. 같은 시드면 항상 같은 맵 (저장 데이터가 지형을 따로 저장하지 않아도 됨).
import { World, Territory, Tile } from './world.js';
import { MAP, TERRITORY_LAYOUT, START_TERRITORY, CITY_PROFILES } from '../core/config.js';
import { createRng } from '../core/util.js';

export class MapGenerator {
  constructor(buildingFactory, registry, seed = MAP.SEED) {
    this.factory = buildingFactory;
    this.registry = registry;
    this.rng = createRng(seed);
    this.cityIndex = 0;
  }

  generate() {
    const N = MAP.TERRITORIES, S = MAP.TERRITORY_SIZE;
    const world = new World(N, S);
    for (let tj = 0; tj < N; tj++) for (let ti = 0; ti < N; ti++) {
      const T = new Territory(world.territories.length, ti, tj, TERRITORY_LAYOUT[tj][ti]);
      T.owned = ti === START_TERRITORY.ti && tj === START_TERRITORY.tj;
      world.addTerritory(T);
      for (let lj = 0; lj < S; lj++) for (let li = 0; li < S; li++) world.addTile(new Tile(ti * S + li, tj * S + lj, T));
    }
    for (const T of world.territories) this.populate(world, T);
    return world;
  }

  populate(world, T) {
    const at = (li, lj) => world.territoryLocal(T, li, lj);
    if (T.owned) {
      this.placeCity(world, at(0, 2));
      at(7, 3).resource = 'ore'; at(4, 0).resource = 'ore';
      at(6, 7).resource = 'wood'; at(0, 6).ground = 'dense';
      return;
    }
    const repeat = (n, fn) => { for (let k = 0; k < n; k++) fn(); };
    switch (T.type) {
      case 'forest':
        repeat(5, () => this.pick(world, T).resource = 'wood');
        repeat(7, () => this.pick(world, T, true).ground = 'dense');
        break;
      case 'mountain':
        repeat(4, () => this.pick(world, T).resource = 'ore');
        repeat(9, () => this.pick(world, T).ground = 'rock');
        break;
      case 'lake':
        for (let a = 2; a < 6; a++) for (let b = 2; b < 6; b++)
          if (!((a === 2 || a === 5) && (b === 2 || b === 5))) at(a, b).ground = 'water';
        this.placeCity(world, this.pickArea(world, T));
        this.pick(world, T).resource = 'wood';
        break;
      case 'plains':
        this.placeCity(world, this.pickArea(world, T));
        this.pick(world, T).resource = 'ore';
        this.pick(world, T).resource = 'wood';
        repeat(2, () => this.pick(world, T).ground = 'dense');
        break;
    }
  }

  isFree(t) { return t && t.isLand && !t.resource && !t.building; }

  pick(world, T, innerOnly = false) {
    const S = world.territorySize;
    const list = T.tiles.filter(t => this.isFree(t) && (!innerOnly || this.isInner(t, T, S)));
    return list[Math.floor(this.rng() * list.length)];
  }

  isInner(t, T, S) {
    const li = t.i - T.ti * S, lj = t.j - T.tj * S;
    return li > 0 && lj > 0 && li < S - 1 && lj < S - 1;
  }

  pickArea(world, T) {
    const S = world.territorySize;
    const ok = T.tiles.filter(t => {
      const li = t.i - T.ti * S, lj = t.j - T.tj * S;
      if (li < 1 || lj < 1 || li > S - 3 || lj > S - 3) return false;
      return [[0, 0], [1, 0], [0, 1], [1, 1]].every(([a, b]) => this.isFree(world.tileAt(t.i + a, t.j + b)));
    });
    return ok[Math.floor(this.rng() * ok.length)];
  }

  placeCity(world, anchor) {
    const tiles = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => world.tileAt(anchor.i + a, anchor.j + b));
    const profile = CITY_PROFILES[this.cityIndex++ % CITY_PROFILES.length];
    this.registry.add(this.factory.create('city', tiles, profile));
  }
}
