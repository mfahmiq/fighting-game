/* audio.js — procedural WebAudio sound effects. No audio files, no network. */

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  _tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }

  _noise(dur, vol, lowpass) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = lowpass;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(t0);
  }

  swing() { this._noise(0.09, 0.12, 1800); }
  hit() { this._noise(0.12, 0.35, 900); this._tone(160, 0.1, 'square', 0.18, 60); }
  heavy() { this._noise(0.18, 0.45, 700); this._tone(110, 0.16, 'square', 0.25, 45); }
  block() { this._tone(520, 0.08, 'triangle', 0.2, 380); this._noise(0.06, 0.15, 3200); }
  special() { this._tone(300, 0.22, 'sawtooth', 0.14, 900); }
  ko() { this._noise(0.5, 0.5, 500); this._tone(90, 0.45, 'square', 0.3, 35); }
  round() { this._tone(660, 0.12, 'triangle', 0.22); setTimeout(() => this._tone(880, 0.18, 'triangle', 0.22), 120); }
  jump() { this._tone(240, 0.1, 'sine', 0.1, 420); }
}
