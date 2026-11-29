// 게임 주스: 파티클(동전·먼지·반짝임·연기·고리·색종이), 떠오르는 숫자, 건물 등장 애니메이션, 선로 반짝임.
// 좌표는 모두 아이소 투영 후 월드 좌표. 시간은 실제 시간(일시정지와 무관하게 연출이 움직임).
import { PALETTE } from '../core/config.js';
import { iso } from './camera.js';
import { tone } from './pen.js';

const easeOutBack = t => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const rand = (a, b) => a + Math.random() * (b - a);
const CONFETTI = ['#D6B25E', '#A65A45', '#6A8297', '#7FA15F', '#EADFC6'];

export class Effects {
  constructor() { this.particles = []; this.texts = []; this.spawns = new Map(); this.flashes = new Map(); this.pulses = new Map(); this.now = 0; this.shakeAmt = 0; }

  update(dt) {
    this.now += dt;
    for (const p of this.particles) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt; p.vx *= p.drag || 1; p.life -= dt; p.spin = (p.spin || 0) + (p.vs || 0) * dt;
    }
    this.particles = this.particles.filter(p => p.life > 0);
    for (const f of this.texts) { f.y -= 26 * dt; f.life -= dt; }
    this.texts = this.texts.filter(f => f.life > 0);
    for (const [k, t] of this.spawns) if (this.now - t > 0.6) this.spawns.delete(k);
    for (const [k, t] of this.flashes) if (this.now - t > 0.9) this.flashes.delete(k);
    for (const [k, t] of this.pulses) if (this.now - t > 0.7) this.pulses.delete(k);
    this.shakeAmt = Math.max(0, this.shakeAmt - dt * 30);
  }

  // 화면 흔들림 (레벨업·완성 같은 큰 순간에만 살짝)
  shake(px = 6) { this.shakeAmt = Math.max(this.shakeAmt, px); }
  shakeOffset() { const s = this.shakeAmt; return s > 0.05 ? [rand(-s, s), rand(-s, s)] : [0, 0]; }
  // 건물 등 임의 대상의 짧은 반짝임 (납품 막대)
  pulse(key) { this.pulses.set(key, this.now); }
  pulseAlpha(key) { if (!this.pulses.has(key)) return 0; return Math.max(0, 1 - (this.now - this.pulses.get(key)) / 0.7); }
  // 방사형 빛줄기 + 별 (레벨업)
  burst(i, j, h = 60, color = '#F4D35E') {
    const [x, y] = iso(i, j, h);
    for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; this.add({ kind: 'ray', x, y, a, vx: 0, vy: 0, life: 0.75, max: 0.75, r: 0, color }); }
    for (let k = 0; k < 10; k++) { const a = Math.random() * Math.PI * 2, v = rand(90, 190); this.add({ kind: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7 - 40, drag: 0.95, life: rand(0.6, 0.9), max: 0.9, r: rand(4, 7) }); }
  }

  add(p) { if (this.particles.length < 600) this.particles.push(p); }

  coins(i, j, n = 8) {
    const [x, y] = iso(i, j, 40);
    for (let k = 0; k < n; k++) this.add({ kind: 'coin', x, y, vx: rand(-70, 70), vy: rand(-170, -90), g: 420, life: rand(0.7, 1), max: 1, vs: rand(8, 14), r: rand(3.5, 5) });
  }
  dust(i, j, n = 10) {
    const [x, y] = iso(i, j);
    for (let k = 0; k < n; k++) { const a = Math.random() * Math.PI * 2; this.add({ kind: 'dust', x, y, vx: Math.cos(a) * rand(30, 70), vy: Math.sin(a) * rand(12, 30) - 10, drag: 0.94, life: rand(0.45, 0.7), max: 0.7, r: rand(4, 7) }); }
  }
  sparkle(i, j) {
    const [x, y] = iso(i, j, 4);
    for (let k = 0; k < 3; k++) this.add({ kind: 'spark', x: x + rand(-10, 10), y: y + rand(-6, 6), vx: 0, vy: rand(-30, -14), life: rand(0.4, 0.7), max: 0.7, r: rand(3, 5) });
  }
  smoke(x, y) { this.add({ kind: 'smoke', x, y, vx: rand(4, 14), vy: rand(-26, -16), life: 1.1, max: 1.1, r: rand(2.5, 4) }); }
  ring(i, j, color = PALETTE.gold) { const [x, y] = iso(i, j, 30); this.add({ kind: 'ring', x, y, vx: 0, vy: 0, life: 0.8, max: 0.8, r: 6, color }); }
  confetti(x, y, n = 40) {
    for (let k = 0; k < n; k++) this.add({ kind: 'confetti', x: x + rand(-30, 30), y, vx: rand(-160, 160), vy: rand(-300, -150), g: 380, drag: 0.985, life: rand(1.2, 1.8), max: 1.8, vs: rand(-10, 10), color: CONFETTI[k % CONFETTI.length] });
  }
  text(text, i, j, { color = PALETTE.gold, size = 16 } = {}) { const [x, y] = iso(i, j, 50); this.texts.push({ text, x, y, life: 1.5, max: 1.5, color, size }); }

  spawn(key) { this.spawns.set(key, this.now); }
  spawnScale(key) {
    if (!this.spawns.has(key)) return 1;
    const t = Math.min(1, (this.now - this.spawns.get(key)) / 0.45);
    return Math.max(0.01, easeOutBack(t));
  }
  flash(tiles) { for (const t of tiles) this.flashes.set(t, this.now); }
  flashAlpha(tile) { if (!this.flashes.has(tile)) return 0; return Math.max(0, 1 - (this.now - this.flashes.get(tile)) / 0.9); }

  draw(pen) {
    const c = pen.ctx;
    for (const p of this.particles) {
      const a = Math.max(0, Math.min(1, p.life / p.max));
      c.globalAlpha = a;
      if (p.kind === 'coin') {
        c.save(); c.translate(p.x, p.y); c.scale(Math.max(0.15, Math.abs(Math.cos(p.spin))), 1);
        c.beginPath(); c.arc(0, 0, p.r, 0, 7); c.fillStyle = tone('#E8C34A'); c.fill(); c.lineWidth = 1.4; c.strokeStyle = PALETTE.ink; c.stroke(); c.restore();
      } else if (p.kind === 'dust') {
        c.beginPath(); c.arc(p.x, p.y, p.r * (1.6 - a * 0.6), 0, 7); c.fillStyle = 'rgba(234,223,198,.9)'; c.fill();
      } else if (p.kind === 'smoke') {
        c.beginPath(); c.arc(p.x, p.y, p.r * (2.4 - a * 1.4), 0, 7); c.fillStyle = `rgba(240,234,222,${0.85 * a})`; c.fill();
        c.lineWidth = 1.1; c.strokeStyle = `rgba(46,36,29,${0.5 * a})`; c.stroke();
      } else if (p.kind === 'spark') {
        c.save(); c.translate(p.x, p.y); c.rotate(this.now * 4); c.fillStyle = '#FFF6D8';
        c.beginPath(); for (let k = 0; k < 8; k++) { const r = k % 2 ? p.r * 0.35 : p.r; const ang = k * Math.PI / 4; c.lineTo(Math.cos(ang) * r, Math.sin(ang) * r); } c.closePath(); c.fill(); c.restore();
      } else if (p.kind === 'ring') {
        c.beginPath(); c.ellipse(p.x, p.y, p.r + (1 - a) * 60, (p.r + (1 - a) * 60) * 0.5, 0, 0, 7); c.lineWidth = 4 * a + 1; c.strokeStyle = tone(p.color); c.stroke();
      } else if (p.kind === 'ray') {
        const t = 1 - a, r0 = 18 + t * 70, r1 = r0 + 26 * a;
        c.beginPath(); c.moveTo(p.x + Math.cos(p.a) * r0, p.y + Math.sin(p.a) * r0 * 0.6); c.lineTo(p.x + Math.cos(p.a) * r1, p.y + Math.sin(p.a) * r1 * 0.6);
        c.lineWidth = 5 * a + 1; c.strokeStyle = tone(p.color); c.stroke();
      } else if (p.kind === 'confetti') {
        c.save(); c.translate(p.x, p.y); c.rotate(p.spin); c.fillStyle = tone(p.color); c.fillRect(-4, -2.5, 8, 5); c.restore();
      }
    }
    c.globalAlpha = 1;
    for (const f of this.texts) {
      const t = 1 - f.life / f.max, s = t < 0.15 ? easeOutBack(t / 0.15) : 1;
      c.globalAlpha = Math.max(0, Math.min(1, f.life / 0.5));
      c.save(); c.translate(f.x, f.y); c.scale(s, s);
      c.font = `${f.size}px Jua, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 4.5; c.strokeStyle = PALETTE.ink;
      c.strokeText(f.text, 0, 0); c.fillStyle = tone(f.color); c.fillText(f.text, 0, 0); c.restore();
    }
    c.globalAlpha = 1;
  }
}
