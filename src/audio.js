/**
 * Procedural Web Audio synthesizer for TIGER RUSH – Operation: Safe Return.
 * Produces forest ambience, drone sonar, tiger vocalizations, footsteps, and alerts
 * without requiring external audio downloads.
 */
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ambientNode = null;
    this.ambientGain = null;
    this.lastStepTime = 0;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.startAmbient();
  }

  startAmbient() {
    if (!this.ctx || this.ambientNode) return;
    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1150;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.045;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start();
    this.ambientNode = noise;
    this.ambientGain = gain;
  }

  tone(freq, duration, type = 'sine', volume = 0.12, endFreq = null) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playFootstep(running) {
    if (this.muted || !this.ctx) return;
    const now = performance.now();
    const interval = running ? 260 : 420;
    if (now - this.lastStepTime < interval) return;
    this.lastStepTime = now;
    this.tone(running ? 115 : 88, 0.07, 'triangle', running ? 0.06 : 0.035, 42);
  }

  playDroneScan() {
    this.tone(540, 0.18, 'sine', 0.11, 920);
    setTimeout(() => this.tone(880, 0.25, 'sine', 0.09, 620), 110);
  }

  playCheckpoint() {
    this.tone(523.25, 0.14, 'triangle', 0.14);
    setTimeout(() => this.tone(659.25, 0.14, 'triangle', 0.14), 100);
    setTimeout(() => this.tone(783.99, 0.28, 'triangle', 0.15), 200);
  }

  playPlaceBarricade() {
    this.tone(170, 0.12, 'square', 0.08, 70);
  }

  playWaterSplash() {
    this.tone(440, 0.22, 'sine', 0.09, 260);
    setTimeout(() => this.tone(660, 0.18, 'sine', 0.07, 420), 80);
  }

  playAcousticSignal() {
    // Gentle low-stress ranger whistle chime
    this.tone(680, 0.22, 'sine', 0.08, 760);
    setTimeout(() => this.tone(760, 0.26, 'sine', 0.07, 620), 180);
  }

  playTigerGrowl(stress = 40) {
    if (this.muted || !this.ctx) return;
    const high = stress >= 75;
    this.tone(high ? 145 : 95, high ? 0.48 : 0.36, 'sawtooth', high ? 0.14 : 0.09, high ? 78 : 54);
    this.tone(high ? 190 : 120, 0.3, 'triangle', 0.08, 65);
  }

  playEmergency() {
    this.tone(620, 0.14, 'sawtooth', 0.1);
    setTimeout(() => this.tone(480, 0.18, 'sawtooth', 0.1), 160);
  }

  playVictory() {
    [523, 659, 784, 1046].forEach((f, idx) => {
      setTimeout(() => this.tone(f, 0.28, 'triangle', 0.14), idx * 120);
    });
  }

  playDefeat() {
    [340, 280, 210].forEach((f, idx) => {
      setTimeout(() => this.tone(f, 0.32, 'sawtooth', 0.1), idx * 160);
    });
  }
}
