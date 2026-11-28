// 저장소 추상화. 게임은 이 인터페이스(load/save/clear)에만 의존한다 (DIP).
export class LocalStorageRepository {
  constructor(key) { this.key = key; }
  load() { try { return JSON.parse(localStorage.getItem(this.key) || 'null'); } catch (e) { return null; } }
  save(data) { try { localStorage.setItem(this.key, JSON.stringify(data)); return true; } catch (e) { return false; } }
  clear() { try { localStorage.removeItem(this.key); } catch (e) { /* 저장소를 쓸 수 없는 환경 */ } }
}

export class MemoryRepository {
  constructor() { this.data = null; }
  load() { return this.data; }
  save(d) { this.data = JSON.parse(JSON.stringify(d)); return true; }
  clear() { this.data = null; }
}
