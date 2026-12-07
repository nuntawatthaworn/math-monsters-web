import type { MonsterStageSkill, SkillSfxKind } from '../../shared/skills';
import { EVOLUTION_REVEAL_AT } from './skillPresentation';

const EVOLUTION_SOUND = [
  { root: 156, charge: 0.32, crack: 0.36, bass: 0.12, shimmer: 3 },
  { root: 131, charge: 0.45, crack: 0.49, bass: 0.2, shimmer: 5 },
  { root: 98, charge: 0.6, crack: 0.64, bass: 0.29, shimmer: 7 },
];

const midiHz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
const MUSIC_STEP = 60 / 160 / 4; // one sixteenth note at 160 bpm
// 8 bars (I V vi IV I V IV V in C). Melody is eighth notes, 0 = rest.
const MATCH_MELODY = [
  76, 79, 84, 79, 76, 79, 84, 0,
  83, 79, 74, 79, 83, 79, 86, 0,
  81, 0, 76, 81, 84, 0, 81, 76,
  77, 81, 84, 81, 77, 81, 84, 0,
  79, 79, 84, 0, 79, 79, 88, 0,
  86, 0, 83, 0, 79, 0, 83, 86,
  84, 0, 81, 0, 77, 0, 81, 84,
  74, 79, 83, 86, 83, 86, 91, 0,
];
const MATCH_BASS = [36, 43, 45, 41, 36, 43, 41, 43];
const MATCH_CHORDS = [[60, 64, 67], [59, 62, 67], [57, 60, 64], [57, 60, 65], [60, 64, 67], [59, 62, 67], [57, 60, 65], [59, 62, 67]];

class SoundManager {
  private musicTimer = 0;
  private musicBus: GainNode | null = null;
  private musicNoise: AudioBuffer | null = null;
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

  private noiseHit(ctx: AudioContext, out: GainNode, delay: number, dur: number, vol: number, highpass: number) {
    if (!this.musicNoise) {
      const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      this.musicNoise = buffer;
    }
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.musicNoise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = highpass;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(gain).connect(out);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.02);
    src.onended = () => gain.disconnect();
  }

  // Looping dance-march: four-on-the-floor drums, bouncy bass, off-beat chord stabs and a chiptune hook.
  // Scheduled a little ahead of the clock so the loop never gaps.
  startMatchMusic() {
    this.stopMusic();
    const ctx = this.getContext();
    if (!ctx || !this.master) return;
    const bus = ctx.createGain();
    bus.gain.value = 0.55;
    bus.connect(this.master);
    this.musicBus = bus;
    let step = 0;
    let next = ctx.currentTime + 0.05;
    const schedule = () => {
      while (next < ctx.currentTime + 0.4) {
        const d = Math.max(0, next - ctx.currentTime);
        const pos = step % 16; // sixteenth within the bar
        const bar = Math.floor(step / 16) % 8;
        const tone = (midi: number, dur: number, type: OscillatorType, vol: number, at = d) =>
          this.playTone(midiHz(midi), dur, type, vol, undefined, at, 0, bus);

        if (pos % 4 === 0) this.playTone(130, 0.11, 'sine', 0.24, 42, d, 0, bus); // kick
        if (pos === 4 || pos === 12 || (bar === 7 && pos > 12)) { // snare, with a roll on the last bar
          this.noiseHit(ctx, bus, d, 0.12, 0.13, 1400);
          this.playTone(200, 0.07, 'triangle', 0.07, 120, d, 0, bus);
        }
        if (pos % 2 === 0) this.noiseHit(ctx, bus, d, pos === 14 ? 0.1 : 0.035, pos === 14 ? 0.045 : 0.03, 6500);

        if (pos % 2 === 0) { // bouncing bass: root, octave, root, octave...
          const root = MATCH_BASS[bar];
          tone(root + (pos % 4 === 2 ? 12 : 0), MUSIC_STEP * 1.7, 'triangle', 0.17);
        }
        if (pos % 4 === 2) MATCH_CHORDS[bar].forEach((m) => tone(m, 0.07, 'square', 0.03)); // "pah" stab

        const note = pos % 2 === 0 ? MATCH_MELODY[Math.floor(step / 2) % MATCH_MELODY.length] : 0;
        if (note) {
          tone(note, MUSIC_STEP * 1.8, 'square', 0.045);
          tone(note, MUSIC_STEP * 1.8, 'triangle', 0.08);
        }
        next += MUSIC_STEP;
        step++;
      }
    };
    schedule();
    this.musicTimer = window.setInterval(schedule, 100);
  }

  stopMusic() {
    window.clearInterval(this.musicTimer);
    const bus = this.musicBus;
    this.musicBus = null;
    if (!bus || !this.ctx) return;
    bus.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    setTimeout(() => bus.disconnect(), 500);
  }

  playTugVictory() {
    const note = (midi: number, at: number, dur: number, type: OscillatorType = 'triangle', vol = 0.15) =>
      this.playTone(midiHz(midi), dur, type, vol, undefined, at);
    [[72, 0, 0.12], [72, 0.15, 0.12], [72, 0.3, 0.12], [76, 0.45, 0.4], [74, 0.95, 0.14], [76, 1.1, 0.14], [79, 1.25, 0.9]]
      .forEach(([m, at, dur]) => note(m, at, dur));
    [48, 60, 64, 67].forEach((m) => note(m, 1.25, 1.1, 'sine', 0.09));
    const ctx = this.getContext();
    if (ctx && this.master) {
      this.noiseHit(ctx, this.master, 1.25, 1.1, 0.14, 3500); // cymbal crash
      [0, 0.1, 0.2, 0.3, 0.4].forEach((at) => this.noiseHit(ctx, this.master!, at, 0.06, 0.1, 1800)); // drum roll
    }
    [84, 88, 91, 96].forEach((m, i) => note(m, 1.6 + i * 0.12, 0.5, 'sine', 0.07));
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      this.playTone(f, i === 3 ? 0.45 : 0.15, 'triangle', 0.15, undefined, i * 0.11);
    });
  }
}

export const soundManager = new SoundManager();
