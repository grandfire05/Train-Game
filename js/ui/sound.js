// 효과음: 파일 없이 WebAudio로 합성. 첫 사용자 입력 때 오디오를 깨우고, 음소거 여부는 localStorage에 기억.
const MUTE_KEY = 'train-loop-mute';

const SOUNDS = {
  click:   [{ f: 660, to: 520, d: 0.06, type: 'triangle', v: 0.18 }],
  pick:    [{ f: 520, to: 780, d: 0.08, type: 'triangle', v: 0.2 }],
  coin:    [{ f: 1320, d: 0.06, type: 'square', v: 0.07 }, { f: 1760, d: 0.12, at: 0.06, type: 'square', v: 0.07 }],
  build:   [{ f: 160, to: 70, d: 0.18, type: 'sine', v: 0.45 }, { noise: true, d: 0.12, v: 0.18 }],
  track:   [{ f: 300, to: 420, d: 0.07, type: 'triangle', v: 0.16 }, { f: 420, to: 560, d: 0.07, at: 0.07, type: 'triangle', v: 0.16 }],
  remove:  [{ noise: true, d: 0.18, v: 0.22 }, { f: 220, to: 110, d: 0.15, type: 'sawtooth', v: 0.08 }],
  error:   [{ f: 200, d: 0.09, type: 'square', v: 0.09 }, { f: 150, d: 0.12, at: 0.1, type: 'square', v: 0.09 }],
  train:   [{ f: 587, d: 0.16, type: 'triangle', v: 0.16 }, { f: 740, d: 0.22, at: 0.04, type: 'triangle', v: 0.12 }],
  whoosh:  [{ noise: true, d: 0.22, v: 0.12, sweep: true }],
  levelup: [523, 659, 784, 1047].map((f, k) => ({ f, d: 0.16, at: k * 0.09, type: 'triangle', v: 0.2 })),
  fanfare: [523, 659, 784, 659, 784, 1047].map((f, k) => ({ f, d: k === 5 ? 0.4 : 0.13, at: k * 0.11, type: 'square', v: 0.08 })),
};

export class Sound {
  constructor(storage = window.localStorage) {
    this.storage = storage; this.ctx = null; this.lastAt = {};
    try { this.muted = storage.getItem(MUTE_KEY) === '1'; } catch { this.muted = false; }
    const wake = () => this.unlock();
    window.addEventListener('pointerdown', wake, { once: true });
    window.addEventListener('keydown', wake, { once: true });
  }

  unlock() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { this.ctx = new AC(); this.master = this.ctx.createGain(); this.master.gain.value = 0.6; this.master.connect(this.ctx.destination); } catch { this.ctx = null; }
  }

  toggle() { this.muted = !this.muted; try { this.storage.setItem(MUTE_KEY, this.muted ? '1' : '0'); } catch {} }

  play(name) {
    if (this.muted || !this.ctx || !SOUNDS[name]) return;
    const now = this.ctx.currentTime;
    if (this.lastAt[name] && now - this.lastAt[name] < 0.05) return; // 같은 소리 겹침 방지
    this.lastAt[name] = now;
    for (const n of SOUNDS[name]) this.note(n, now + (n.at || 0));
  }

  note(n, t) {
    const c = this.ctx, g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(n.v, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + n.d);
    g.connect(this.master);
    let src;
    if (n.noise) {
      const len = Math.ceil(c.sampleRate * n.d), buf = c.createBuffer(1, len, c.sampleRate), data = buf.getChannelData(0);
      for (let k = 0; k < len; k++) data[k] = Math.random() * 2 - 1;
      src = c.createBufferSource(); src.buffer = buf;
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(n.sweep ? 400 : 900, t);
      if (n.sweep) f.frequency.exponentialRampToValueAtTime(2400, t + n.d);
      src.connect(f); f.connect(g);
    } else {
      src = c.createOscillator(); src.type = n.type; src.frequency.setValueAtTime(n.f, t);
      if (n.to) src.frequency.exponentialRampToValueAtTime(n.to, t + n.d);
      src.connect(g);
    }
    src.start(t); src.stop(t + n.d + 0.02);
  }
}
