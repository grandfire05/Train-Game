// 실행 취소 스택. 각 동작이 되돌리는 방법을 함께 등록한다 (Command 패턴).
export class UndoService {
  constructor(events, limit = 30) { this.events = events; this.limit = limit; this.stack = []; }
  push(label, revert) { this.stack.push({ label, revert }); if (this.stack.length > this.limit) this.stack.shift(); this.events.emit('undo:changed'); }
  get canUndo() { return this.stack.length > 0; }
  peek() { return this.stack[this.stack.length - 1] || null; }
  undo() {
    const cmd = this.stack.pop();
    if (!cmd) return null;
    const ok = cmd.revert();
    this.events.emit('undo:changed');
    return ok === false ? null : cmd.label;
  }
  clear() { this.stack = []; this.events.emit('undo:changed'); }
}
