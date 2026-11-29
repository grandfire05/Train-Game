// 배경음악: 한 곡을 끊김 없이 계속 반복한다.
//  · 게임 배속·일시정지·낮밤과는 상관없이 그대로 흐른다 (게임 시계를 보지 않음)
//  · 브라우저 정책상 첫 클릭/키 입력 때 시작, 탭을 숨기면 잠깐 멈췄다가 돌아오면 이어서
//  · 켜기/끄기·음량은 localStorage에 기억. 효과음 음소거와는 따로
const MUSIC_KEY = 'train-loop-music';      // '0'이면 끔
const VOLUME_KEY = 'train-loop-music-vol'; // 0~1
export const BGM_SRC = 'audio/bgm_folk_loop.mp3';

export class Music {
  constructor({ src = BGM_SRC, storage = window.localStorage } = {}) {
    this.src = src; this.storage = storage;
    this.on = this.read(MUSIC_KEY, '1') !== '0';
    this.volume = Math.max(0, Math.min(1, parseFloat(this.read(VOLUME_KEY, '0.45')) || 0));
    this.ctx = null; this.gain = null; this.node = null; this.el = null; this.started = false;
    const wake = () => this.start();
    window.addEventListener('pointerdown', wake, { once: true });
    window.addEventListener('keydown', wake, { once: true });
    document.addEventListener('visibilitychange', () => this.onVisibility());
  }
  read(k, d) { try { const v = this.storage.getItem(k); return v === null ? d : v; } catch { return d; } }
  write(k, v) { try { this.storage.setItem(k, v); } catch {} }

  // 첫 입력 때 한 번: WebAudio로 받아 이음매 없이 반복, 안 되면 <audio loop>로
  async start() {
    if (this.started) return;
    this.started = true;
    const AC = window.AudioContext || window.webkitAudioContext;
    try {
      if (!AC) throw new Error('no WebAudio');
      this.ctx = new AC();
      this.gain = this.ctx.createGain(); this.gain.gain.value = 0; this.gain.connect(this.ctx.destination);
      const res = await fetch(this.src);
      if (!res.ok) throw new Error(`bgm ${res.status}`);
      const buf = await this.ctx.decodeAudioData(await res.arrayBuffer());
      const node = this.ctx.createBufferSource();
      node.buffer = buf; node.loop = true;
      const [a, b] = Music.trim(buf); node.loopStart = a; node.loopEnd = b; // mp3 앞뒤 무음 빼고 반복
      node.connect(this.gain); node.start(0, a);
      this.node = node;
    } catch (err) {
      // 파일로 직접 연 경우(fetch 불가) 등: 기본 오디오 요소로
      if (this.ctx) { try { this.ctx.close(); } catch {} this.ctx = null; this.gain = null; }
      this.el = new Audio(this.src); this.el.loop = true; this.el.volume = 0;
    }
    this.apply(true);
  }

  // 앞뒤로 아주 작은 소리만 있는 구간(인코더 여백)을 찾아 반복 구간을 정한다
  static trim(buf) {
    const d = buf.getChannelData(0), n = d.length, th = 0.0015, rate = buf.sampleRate;
    let s = 0, e = n - 1;
    while (s < n && Math.abs(d[s]) < th) s++;
    while (e > s && Math.abs(d[e]) < th) e--;
    s = Math.min(s, Math.floor(rate * 0.1)); e = Math.max(e, n - 1 - Math.floor(rate * 0.1)); // 최대 0.1초까지만 잘라냄
    return [s / rate, (e + 1) / rate];
  }

  // 지금 설정(켜기·음량)을 소리에 반영. fade = 부드럽게
  apply(fade = false) {
    const target = this.on && !document.hidden ? this.volume * 0.6 : 0;
    if (this.ctx && this.gain) {
      if (target > 0 && this.ctx.state === 'suspended') this.ctx.resume();
      const t = this.ctx.currentTime;
      this.gain.gain.cancelScheduledValues(t);
      this.gain.gain.setValueAtTime(this.gain.gain.value, t);
      this.gain.gain.linearRampToValueAtTime(target, t + (fade ? 1.5 : 0.15));
    } else if (this.el) {
      this.el.volume = target;
      if (target > 0) { const p = this.el.play(); if (p && p.catch) p.catch(() => {}); } else this.el.pause();
    }
  }
  onVisibility() {
    if (!this.started) return;
    if (this.ctx) { if (document.hidden) this.ctx.suspend(); else { this.ctx.resume(); this.apply(true); } }
    else this.apply();
  }

  toggle() { this.on = !this.on; this.write(MUSIC_KEY, this.on ? '1' : '0'); if (!this.started) this.start(); else this.apply(true); }
  setVolume(v) { this.volume = Math.max(0, Math.min(1, v)); this.write(VOLUME_KEY, String(this.volume)); this.apply(); }
}
