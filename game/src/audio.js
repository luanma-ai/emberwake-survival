// Procedural sound: the sea, the fire, and the small ugly noises of surviving.
export class AudioKit {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noise = null;
    this.nightGain = null;
    this.seaGain = null;
    this.started = false;
  }

  start() {
    if (this.started) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.42;
      this.master.connect(this.ctx.destination);

      const length = this.ctx.sampleRate * 2;
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
      this.noise = buffer;

      // Sea: brown-ish noise, slowly breathing.
      const sea = this.ctx.createBufferSource();
      sea.buffer = buffer;
      sea.loop = true;
      const seaFilter = this.ctx.createBiquadFilter();
      seaFilter.type = 'lowpass';
      seaFilter.frequency.value = 420;
      this.seaGain = this.ctx.createGain();
      this.seaGain.gain.value = 0.10;
      sea.connect(seaFilter).connect(this.seaGain).connect(this.master);
      sea.start();

      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.value = 0.11;
      lfoGain.gain.value = 0.05;
      lfo.connect(lfoGain).connect(this.seaGain.gain);
      lfo.start();

      // Night drone: two low strings a fifth apart.
      const drone = this.ctx.createGain();
      drone.gain.value = 0.0;
      this.nightGain = drone;
      drone.connect(this.master);
      for (const [freq, detune] of [[55, -6], [82.5, 4]]) {
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = freq;
        osc.detune.value = detune;
        osc.connect(drone);
        osc.start();
      }
      this.started = true;
    } catch {
      this.started = false;
    }
  }

  update(nightAmount) {
    if (!this.ctx || !this.nightGain) return;
    const target = 0.018 + nightAmount * 0.045;
    this.nightGain.gain.setTargetAtTime(target, this.ctx.currentTime, 1.2);
  }

  tone(freq, duration, type = 'triangle', volume = 0.14) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq * 0.62), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain).connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  burst(duration, frequency, volume = 0.2, q = 1) {
    if (!this.ctx || !this.noise) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  gather(type) {
    const base = type === 'stone' ? 240 : type === 'berry' ? 520 : 330;
    this.tone(base, 0.11, 'triangle', 0.10);
    this.tone(base * 1.5, 0.09, 'sine', 0.06);
  }

  craft() {
    this.tone(392, 0.18, 'triangle', 0.10);
    setTimeout(() => this.tone(587, 0.22, 'triangle', 0.09), 70);
  }

  build() {
    this.burst(0.16, 300, 0.24, 0.7);
    this.tone(180, 0.14, 'square', 0.06);
  }

  ignite() {
    this.burst(0.5, 900, 0.22, 0.4);
    this.tone(220, 0.4, 'sine', 0.08);
  }

  swing() {
    this.burst(0.09, 1400, 0.12, 1.2);
  }

  hit() {
    this.burst(0.12, 200, 0.3, 0.6);
    this.tone(90, 0.16, 'square', 0.10);
  }

  hurt() {
    this.tone(110, 0.28, 'sawtooth', 0.13);
    this.burst(0.18, 360, 0.16, 0.5);
  }

  eat() {
    this.tone(300, 0.08, 'sine', 0.10);
    this.tone(220, 0.12, 'sine', 0.08);
  }

  death() {
    this.tone(160, 1.2, 'sawtooth', 0.14);
    this.tone(80, 1.4, 'sine', 0.12);
  }

  win() {
    [392, 494, 587, 784].forEach((freq, i) => setTimeout(() => this.tone(freq, 0.5, 'triangle', 0.10), i * 150));
  }
}
