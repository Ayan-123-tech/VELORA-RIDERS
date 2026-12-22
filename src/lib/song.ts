// "Open Road": an original instrumental written for this site, note by note, and played live by the browser. No samples, no recording.
const BPM = 104, STEP = 60 / BPM / 4, hz = (n: number) => 440 * 2 ** ((n - 69) / 12);
// Two bars per chord: root (MIDI) and chord tones
const PROG = [[45, 57, 60, 64, 71], [41, 57, 60, 65, 69], [48, 55, 60, 64, 67], [43, 55, 59, 62, 69], [45, 57, 60, 64, 69], [41, 53, 57, 60, 67], [38, 57, 62, 65, 69], [40, 56, 59, 64, 68]];
const ARP = [1, 2, 3, 4, 3, 2, 4, 3, 1, 2, 3, 4, 3, 4, 2, 3];
// Lead melody: [step inside the 16 bars, MIDI note, length in steps]
const LEAD = [[0, 76, 6], [6, 74, 2], [8, 72, 8], [16, 71, 4], [20, 72, 4], [24, 69, 8], [32, 72, 6], [38, 74, 2], [40, 76, 8], [48, 77, 4], [52, 76, 4], [56, 72, 8], [64, 79, 6], [70, 76, 2], [72, 74, 8], [80, 76, 4], [84, 74, 4], [88, 72, 8], [96, 74, 12], [108, 71, 4], [112, 67, 4], [116, 69, 4], [120, 71, 8],
  [128, 76, 6], [134, 77, 2], [136, 79, 8], [144, 81, 8], [152, 79, 4], [156, 76, 4], [160, 77, 6], [166, 76, 2], [168, 72, 8], [176, 69, 4], [180, 72, 4], [184, 77, 8], [192, 77, 4], [196, 76, 4], [200, 74, 8], [208, 69, 4], [212, 74, 4], [216, 77, 8], [224, 76, 12], [236, 74, 4], [240, 71, 8], [248, 68, 8]] as const;
const BARS = 48; // 16 bars of build-up, 16 with drums, 16 with the melody, then round again

export class Song {
  ctx: AudioContext; out: GainNode; bus: GainNode; wet: GainNode; noise: AudioBuffer; step = 16 * 14; next = 0; timer?: ReturnType<typeof setInterval>;
  constructor() {
    const c = this.ctx = new AudioContext(); this.out = c.createGain(); this.out.gain.value = 0; const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; const post = c.createGain(); post.gain.value = 0.55; this.out.connect(comp).connect(post).connect(c.destination);
    this.bus = c.createGain(); this.bus.connect(this.out); this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const len = c.sampleRate * 2.4, ir = c.createBuffer(2, len, c.sampleRate); for (let k = 0; k < 2; k++) { const x = ir.getChannelData(k); for (let i = 0; i < len; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3; }
    const rev = c.createConvolver(); rev.buffer = ir; this.wet = c.createGain(); this.wet.gain.value = 0.32; this.wet.connect(rev).connect(this.out);
    const dl = c.createDelay(1), fb = c.createGain(); dl.delayTime.value = STEP * 3; fb.gain.value = 0.34; this.wet.connect(dl); dl.connect(fb).connect(dl); fb.connect(this.out);
  }
  note(type: OscillatorType, n: number, t: number, len: number, vol: number, cut: number, o: { det?: number; send?: number; attack?: number; sweep?: number; vib?: boolean } = {}) {
    const c = this.ctx, g = c.createGain(), f = c.createBiquadFilter(), a = o.attack ?? 0.008; f.type = 'lowpass'; f.frequency.setValueAtTime(cut * (o.sweep ?? 1), t); f.frequency.exponentialRampToValueAtTime(cut, t + Math.min(0.25, len)); f.Q.value = 2;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.setValueAtTime(vol, t + Math.max(a, len * 0.7)); g.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.12);
    for (const d of o.det ? [-o.det, o.det] : [0]) { const s = c.createOscillator(); s.type = type; s.frequency.value = hz(n); s.detune.value = d; if (o.vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(9, t + 0.4); l.connect(lg).connect(s.detune); l.start(t); l.stop(t + len + 0.15); } s.connect(f); s.start(t); s.stop(t + len + 0.15); }
    f.connect(g).connect(this.bus); if (o.send) { const w = c.createGain(); w.gain.value = o.send; g.connect(w).connect(this.wet); }
  }
  hit(t: number, len: number, vol: number, type: BiquadFilterType, freq: number, send = 0) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; f.type = type; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(f).connect(g).connect(this.bus); if (send) { const w = c.createGain(); w.gain.value = send; g.connect(w).connect(this.wet); } s.start(t, Math.random() * 0.5, len + 0.02);
  }
  kick(t: number) { const c = this.ctx, s = c.createOscillator(), g = c.createGain(); s.frequency.setValueAtTime(150, t); s.frequency.exponentialRampToValueAtTime(44, t + 0.11); g.gain.setValueAtTime(0.62, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34); s.connect(g).connect(this.out); s.start(t); s.stop(t + 0.36); this.bus.gain.setValueAtTime(0.62, t); this.bus.gain.linearRampToValueAtTime(1, t + 0.2); }
  play(i: number, t: number) {
    const bar = Math.floor(i / 16) % BARS, s = i % 16, [root, ...ch] = PROG[Math.floor(bar / 2) % 8], part = Math.floor(bar / 16), last = bar % 16 > 13;
    if (s === 0 && bar % 2 === 0) ch.forEach((n, k) => this.note('sawtooth', n, t, STEP * 31, 0.04, part ? 1500 : 650 + bar * 45, { det: 7 + k, attack: 0.5, send: 0.5 }));
    if (part || bar > 3) this.note('triangle', ch[ARP[s] - 1] + 12, t, STEP * 0.9, s % 4 ? 0.045 : 0.07, 2600, { send: 0.55 });
    if (part || bar > 7) { if (s % 2 === 0) this.note('sawtooth', root - (s % 8 === 6 ? 0 : 12) + (s === 14 ? 7 : 0), t, STEP * 1.5, 0.17, 380, { sweep: 4 }); }
    if (part || bar > 11) { if (s % 4 === 0) this.kick(t); if (s % 4 === 2) this.hit(t, 0.07, 0.09, 'highpass', 8000); }
    if (part) { if (s % 8 === 4) { this.hit(t, 0.2, 0.26, 'bandpass', 1900, 0.4); this.note('triangle', 52, t, 0.05, 0.16, 900); } if (s % 2) this.hit(t, 0.03, 0.04, 'highpass', 9500); if (last && s > 11) this.hit(t, 0.1, 0.13 + s * 0.006, 'bandpass', 1400 + s * 60); }
    if (part === 2) for (const [p, n, l] of LEAD) if (p === (bar % 16) * 16 + s) { this.note('sawtooth', n, t, STEP * l * 0.95, 0.06, 2300, { det: 6, attack: 0.03, send: 0.7, vib: true }); this.note('square', n - 12, t, STEP * l * 0.95, 0.018, 1400, { attack: 0.03, send: 0.4 }); }
    if (part && bar % 16 === 0 && s === 0) this.hit(t, 1.6, 0.12, 'highpass', 5000, 0.5);
  }
  start() { // schedules a little ahead, so a busy 3D frame never makes the rhythm stumble
    void this.ctx.resume(); clearInterval(this.timer); this.next = Math.max(this.next, this.ctx.currentTime + 0.08);
    const tick = () => { if (this.next < this.ctx.currentTime) this.next = this.ctx.currentTime + 0.05; while (this.next < this.ctx.currentTime + 0.7) this.play(this.step++, (this.next += STEP) - STEP); }; tick(); this.timer = setInterval(tick, 200);
    this.fade(1.7, 0.6);
  }
  fade(v: number, s: number) { const g = this.out.gain, t = this.ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(v, t + s); }
  stop() { clearInterval(this.timer); this.fade(0, 0.4); setTimeout(() => { if (this.out.gain.value < 0.01) void this.ctx.suspend(); }, 900); }
}