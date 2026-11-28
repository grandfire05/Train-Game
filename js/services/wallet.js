// 골드 보유량. 변경은 이 클래스를 통해서만 일어난다.
export class Wallet {
  constructor(events, gold = 0) { this.events = events; this.gold = gold; }
  canAfford(n) { return this.gold >= n; }
  spend(n) { if (!this.canAfford(n)) return false; this.gold -= n; this.events.emit('gold:changed', this.gold); return true; }
  earn(n) { this.gold += n; this.events.emit('gold:changed', this.gold); }
  set(n) { this.gold = n; this.events.emit('gold:changed', this.gold); }
}
