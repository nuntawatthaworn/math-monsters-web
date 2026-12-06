import type { MonsterStageSkill, SkillSfxKind } from '../../shared/skills';
import { EVOLUTION_REVEAL_AT } from './skillPresentation';

const EVOLUTION_SOUND = [
  { root: 156, charge: 0.32, crack: 0.36, bass: 0.12, shimmer: 3 },
  { root: 131, charge: 0.45, crack: 0.49, bass: 0.2, shimmer: 5 },
  { root: 98, charge: 0.6, crack: 0.64, bass: 0.29, shimmer: 7 },
];

class SoundManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private resuming = false;
  private muted = false;
  private evolutionNoise: AudioBuffer | null = null;
  private evolutionBus: GainNode | null = null;
  private impactNoise: AudioBuffer | null = null;

  // Call during a user gesture so later server events can play audio.
  unlock() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      const ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.85;
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -12;
      compressor.ratio.value = 4;
      master.connect(compressor).connect(ctx.destination);
      this.ctx = ctx;
      this.master = master;
    }

    if (this.ctx.state !== 'running' && !this.resuming && !this.muted) {
      this.resuming = true;
      void this.ctx.resume().catch(() => {}).finally(() => {
        this.resuming = false;
      });
    }
  }

  private getContext(): AudioContext | null {
    if (this.muted || (this.ctx?.state !== 'running' && !this.resuming)) return null;
    return this.ctx;
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.ctx && this.master) {
      this.master.gain.setTargetAtTime(m ? 0 : 0.85, this.ctx.currentTime, 0.008);
    }
  }

  toggleMute(): boolean {
    this.setMuted(!this.muted);
    if (!this.muted) this.unlock();
    return this.muted;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.14,
    slideTo?: number,
    delay = 0,
    pan = 0,
    output = this.master
  ) {
    const ctx = this.getContext();
    if (!ctx || !output) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    const panner = pan && typeof ctx.createStereoPanner === 'function'
      ? ctx.createStereoPanner()
      : null;
    if (panner) {
      panner.pan.value = pan;
      gain.connect(panner).connect(output);
      osc.onended = () => panner.disconnect();
    } else {
      gain.connect(output);
    }
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    this.playTone(520, 0.06, 'triangle', 0.09, 680);
  }

  playCorrect(streak = 1) {
    const boost = Math.min(streak - 1, 8) * 35;
    this.playTone(523.25 + boost, 0.11, 'triangle', 0.14, undefined, 0);
    this.playTone(659.25 + boost, 0.13, 'triangle', 0.15, undefined, 0.07);
    this.playTone(783.99 + boost, 0.22, 'sine', 0.16, undefined, 0.14);
  }

  playWrong() {
    this.playTone(294, 0.15, 'triangle', 0.1, 247);
    this.playTone(220, 0.23, 'sine', 0.11, 165, 0.09);
  }

  playAttack(sfx: SkillSfxKind = 'flame', tier = 2, pan = 0, delay = 0) {
    const power = (0.85 + tier * 0.08) * (pan ? 0.75 : 1);
    const tone = (
      freq: number, duration: number, type: OscillatorType, volume: number,
      slideTo?: number, offset = 0
    ) => this.playTone(freq, duration, type, volume * power, slideTo, delay + offset, pan);
    switch (sfx) {
      case 'jelly':
        tone(380, 0.12, 'sine', 0.12, 690, 0);
        tone(540, 0.1, 'triangle', 0.09, 420, 0.08);
        break;
      case 'claw':
        tone(860, 0.09, 'sawtooth', 0.11, 230, 0);
        tone(760, 0.1, 'sawtooth', 0.11, 190, 0.055);
        if (tier >= 3) tone(940, 0.11, 'sawtooth', 0.1, 210, 0.11);
        break;
      case 'scythe':
        tone(1180, 0.14, 'sawtooth', 0.11, 320, 0);
        tone(1480, 0.18, 'sine', 0.1, 640, 0.05);
        break;
      case 'bite':
        tone(230, 0.12, 'sawtooth', 0.12, 520, 0);
        tone(190, 0.15, 'square', 0.13, 58, 0.09);
        break;
      case 'stomp':
        tone(150, 0.24, 'square', 0.14, 42, 0);
        tone(105, 0.28, 'sawtooth', 0.13, 34, 0.04);
        break;
      case 'wing':
        tone(480, 0.13, 'triangle', 0.11, 250, 0);
        tone(580, 0.14, 'triangle', 0.11, 290, 0.08);
        break;
      case 'bubble':
        tone(420, 0.08, 'sine', 0.11, 760, 0);
        tone(540, 0.08, 'sine', 0.11, 920, 0.06);
        tone(660, 0.09, 'sine', 0.11, 1100, 0.12);
        break;
      case 'wave':
        tone(220, 0.22, 'triangle', 0.13, 540, 0);
        tone(640, 0.18, 'sine', 0.1, 280, 0.07);
        break;
      case 'flame':
        tone(210, 0.18, 'sawtooth', 0.12, 640, 0);
        tone(360, 0.16, 'square', 0.09, 140, 0.07);
        break;
      case 'thunder':
        tone(1380, 0.09, 'sawtooth', 0.12, 240, 0);
        tone(980, 0.11, 'square', 0.1, 170, 0.05);
        tone(1560, 0.12, 'sawtooth', 0.11, 310, 0.1);
        break;
      case 'frost':
        tone(960, 0.12, 'triangle', 0.11, 1440, 0);
        tone(1320, 0.16, 'sine', 0.11, 1780, 0.06);
        break;
      case 'chime':
        [659.25, 880, 1174.66].forEach((f, idx) => {
          tone(f, 0.18, 'sine', 0.11, undefined, idx * 0.055);
        });
        break;
      case 'prism':
        tone(740, 0.15, 'sine', 0.11, 1480, 0);
        tone(987.77, 0.18, 'triangle', 0.11, 1975.5, 0.05);
        break;
      case 'mech':
        tone(420, 0.11, 'square', 0.1, 1260, 0);
        tone(1120, 0.12, 'sawtooth', 0.1, 340, 0.08);
        break;
      case 'steam':
        tone(580, 0.14, 'triangle', 0.11, 760, 0);
        tone(165, 0.2, 'square', 0.11, 68, 0.06);
        break;
      case 'venom':
        tone(720, 0.11, 'sawtooth', 0.11, 210, 0);
        tone(340, 0.12, 'sine', 0.1, 580, 0.08);
        break;
      case 'wind':
      default:
        tone(460, 0.15, 'triangle', 0.11, 860, 0);
        tone(720, 0.14, 'sine', 0.09, 340, 0.07);
        break;
    }
  }

  playImpact(level = 1) {
    const ctx = this.getContext();
    if (!ctx || !this.master) return;
    if (!this.impactNoise) {
      const length = Math.ceil(ctx.sampleRate * 0.24);
      this.impactNoise = ctx.createBuffer(1, length, ctx.sampleRate);
      const samples = this.impactNoise.getChannelData(0);
      for (let i = 0; i < length; i++) {
        samples[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3;
      }
    }

    const burst = ctx.createBufferSource();
    burst.buffer = this.impactNoise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(240, ctx.currentTime + 0.24);
    const gain = ctx.createGain();
    gain.gain.value = 0.24 * level;
    burst.connect(filter).connect(gain).connect(this.master);
    burst.start();
    this.playTone(156, 0.22, 'triangle', 0.21 * level, 54);
    this.playTone(92, 0.29, 'sine', 0.14 * level, 38);
  }

  playBattleReady() {
    this.playTone(196, 0.2, 'triangle', 0.09, 247);
    this.playTone(392, 0.24, 'sine', 0.11, 523, 0.11);
  }

  playBattleWin() {
    this.playTone(523.25, 0.15, 'triangle', 0.1);
    this.playTone(659.25, 0.16, 'triangle', 0.1, undefined, 0.08);
    this.playTone(783.99, 0.28, 'sine', 0.13, undefined, 0.16);
  }

  playEvolve(tier: MonsterStageSkill['tier']) {
    const ctx = this.getContext();
    if (!ctx || !this.master) return;

    const previous = this.evolutionBus;
    if (previous) {
      previous.gain.setTargetAtTime(0, ctx.currentTime, 0.008);
      setTimeout(() => previous.disconnect(), 45);
    }
    const bus = ctx.createGain();
    bus.connect(this.master);
    this.evolutionBus = bus;

    const cue = EVOLUTION_SOUND[Math.max(0, tier - 2)];
    const tone = (
      freq: number, duration: number, type: OscillatorType, volume: number,
      slideTo?: number, delay = 0
    ) => this.playTone(freq, duration, type, volume, slideTo, delay, 0, bus);

    const reveal = EVOLUTION_REVEAL_AT;
    this.playEvolutionNoise(ctx, bus, 0.03, reveal - 0.21, 0.12, cue.charge, 230, 4700);
    tone(cue.root * 0.5, 0.75, 'sine', cue.bass * 0.24, cue.root * 0.72, 0.7);
    tone(cue.root * 4.4, 0.39, 'sine', cue.charge * 0.12, cue.root * 8.3, reveal - 0.45);

    this.playEvolutionNoise(ctx, bus, reveal, 0.012, 0.32, cue.crack, 5900, 280);
    tone(cue.root, 0.42, 'sine', cue.bass, 42, reveal);
    tone(cue.root * 2.4, 0.25, 'triangle', cue.bass * 0.54, 72, reveal);
    for (let i = 0; i < cue.shimmer; i++) {
      const freq = cue.root * (7.2 + i * 2.3);
      tone(freq, 0.47 - i * 0.035, 'sine', 0.072 - i * 0.007, freq * 0.96, reveal + 0.025 + i * 0.044);
    }
  }

  private playEvolutionNoise(
    ctx: AudioContext, output: GainNode, delay: number, rise: number, tail: number,
    volume: number, startFrequency: number, endFrequency: number
  ) {
    if (!this.evolutionNoise) {
      const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      this.evolutionNoise = buffer;
    }

    const start = ctx.currentTime + delay;
    const end = start + rise + tail;
    const source = ctx.createBufferSource();
    source.buffer = this.evolutionNoise;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 0.65;
    filter.frequency.setValueAtTime(startFrequency, start);
    filter.frequency.exponentialRampToValueAtTime(endFrequency, end);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + rise);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    source.connect(filter).connect(gain).connect(output);
    source.start(start);
    source.stop(end);
    source.onended = () => gain.disconnect();
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      this.playTone(f, i === 3 ? 0.45 : 0.15, 'triangle', 0.15, undefined, i * 0.11);
    });
  }
}

export const soundManager = new SoundManager();
