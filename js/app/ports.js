// 좁은 창구 (v6.9, ISP): 화면·입력 클래스에 game 전체 대신 "그 화면이 쓰는 것만" 보이는 객체를 넘긴다.
// - 목록에 없는 것을 꺼내면 콘솔에 [port] 경고 (게임은 멈추지 않음) → 테스트가 경고를 잡아 목록을 바로잡는다
// - services도 필요한 서비스만 다시 좁힌다
const warned = new Set();

export function port(name, src, keys, services = null) {
  const allow = new Set(keys);
  const svc = services ? port(`${name}.services`, src.services, services) : null;
  return new Proxy(src, {
    get(target, key) {
      if (key === 'services' && svc) return svc;
      if (typeof key !== 'string' || allow.has(key)) return target[key];
      const tag = `${name}.${key}`;
      if (!warned.has(tag)) { warned.add(tag); console.warn(`[port] ${tag} 는 이 화면의 창구에 없어요`); }
      return target[key];
    },
    set() { throw new Error(`[port] ${name}: 창구로는 값을 바꿀 수 없어요 (Commands를 쓰세요)`); },
  });
}

// 화면마다 쓰는 것 — 새 화면을 만들면 여기에 한 줄 추가
export const PORTS = {
  infoBar: [['wallet', 'income', 'world', 'territories', 'skills'], ['train']],
  speedBar: [['clock']],
  sidePanel: [['audit', 'cycle', 'goals', 'registry']],
  routeList: [['audit', 'income', 'registry', 'routes']],
  explorePicker: [['expansion']],
  dayBar: [['cycle', 'eras', 'world']],
  settings: [['clock', 'cycle', 'eras']],
  inspector: [['wallet', 'income', 'world', 'routes', 'shipping', 'skills', 'audit'], ['train']],
  contextMenu: [['world', 'eras', 'events', 'registry', 'routes', 'wallet'], ['build', 'train']], // wallet: 건설 설명 창(BuildTooltip)
  renderer: [['world', 'network', 'registry', 'routes', 'shipping', 'audit', 'cycle', 'events', 'expansion', 'territories']],
  feedback: [['wallet', 'world', 'expansion']],
};

export function portsFor(game) {
  const out = {};
  for (const [name, [keys, services]] of Object.entries(PORTS)) out[name] = port(name, game, keys, services || null);
  return out;
}
