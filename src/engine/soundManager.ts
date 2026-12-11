import type { MonsterStageSkill, SkillSfxKind } from '../../shared/skills';
import { EVOLUTION_REVEAL_AT } from './skillPresentation';

const EVOLUTION_SOUND = [
  { root: 156, charge: 0.32, crack: 0.36, bass: 0.12, shimmer: 3 },
  { root: 131, charge: 0.45, crack: 0.49, bass: 0.2, shimmer: 5 },
  { root: 98, charge: 0.6, crack: 0.64, bass: 0.29, shimmer: 7 },
];

const midiHz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
const MASTER_VOLUME = 1.3;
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
const BATTLE_BASS = [45, 41, 43, 40, 45, 41, 38, 40];
const BATTLE_CHORDS = [
  [57, 60, 64], [57, 60, 65], [55, 59, 62], [56, 59, 64],
  [57, 60, 64], [57, 60, 65], [57, 62, 65], [56, 59, 64],
];
const BATTLE_MELODY = [
  69, 76, 81, 0, 79, 76, 72, 76,
  77, 0, 81, 84, 81, 77, 76, 0,
  74, 79, 83, 0, 86, 83, 79, 74,
  76, 0, 80, 83, 88, 83, 80, 0,
  81, 81, 84, 88, 86, 84, 81, 76,
  77, 81, 84, 0, 89, 88, 84, 81,
  86, 86, 89, 93, 89, 86, 81, 77,
  76, 80, 83, 88, 92, 88, 83, 80,
];

// Celebratory 8-bar victory progression: C -> G -> Am7 -> Em7 -> F -> C -> Dm7 -> G7
const VICTORY_MELODY = [
  84, 0, 88, 86, 84, 79, 81, 84,
  83, 0, 86, 84, 83, 79, 83, 86,
  88, 0, 84, 0, 81, 84, 88, 91,
  88, 0, 86, 84, 83, 0, 79, 0,
  81, 0, 84, 86, 88, 0, 84, 81,
  79, 0, 84, 86, 88, 0, 84, 0,
  86, 84, 81, 84, 86, 0, 88, 89,
  86, 0, 91, 0, 88, 86, 83, 86,
];
const VICTORY_BASS = [48, 47, 45, 40, 41, 48, 38, 43];
const VICTORY_CHORDS = [
  [60, 64, 67, 72],
  [59, 62, 67, 71],
  [57, 60, 64, 69],
  [55, 59, 64, 67],
  [57, 60, 65, 69],
  [60, 64, 67, 72],
  [53, 57, 62, 65],
  [55, 59, 62, 67],
];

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
      master.gain.value = this.muted ? 0 : MASTER_VOLUME;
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
      this.master.gain.setTargetAtTime(m ? 0 : MASTER_VOLUME, this.ctx.currentTime, 0.008);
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
    output: AudioNode | null = this.master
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
  startMatchMusic(style: 'match' | 'battle' | 'fight' = 'match') {
    this.stopMusic();
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    if (style === 'fight') {
      this.startFightMusic(ctx, this.master);
      return;
    }
    const battle = style === 'battle';
    const stepTime = battle ? 60 / 172 / 4 : MUSIC_STEP;
    const bass = battle ? BATTLE_BASS : MATCH_BASS;
    const chords = battle ? BATTLE_CHORDS : MATCH_CHORDS;
    const melody = battle ? BATTLE_MELODY : MATCH_MELODY;
    const bus = ctx.createGain();
    bus.gain.value = battle ? 0.68 : 0.55;
    bus.connect(this.master);
    this.musicBus = bus;
    let step = 0;
    let next = ctx.currentTime + 0.05;
    const schedule = () => {
      if (ctx.state !== 'running') return;
      if (next < ctx.currentTime) next = ctx.currentTime + 0.05;
      while (next < ctx.currentTime + 0.4) {
        const d = Math.max(0, next - ctx.currentTime);
        const pos = step % 16; // sixteenth within the bar
        const bar = Math.floor(step / 16) % 8;
        const tone = (midi: number, dur: number, type: OscillatorType, vol: number, at = d) =>
          this.playTone(midiHz(midi), dur, type, vol, undefined, at, 0, bus);

        if (pos % 4 === 0 || (battle && pos === 10)) {
          this.playTone(130, 0.11, 'sine', battle ? 0.32 : 0.24, 42, d, 0, bus);
        }
        if (pos === 4 || pos === 12 || (bar === 7 && pos > 12)) { // snare, with a roll on the last bar
          this.noiseHit(ctx, bus, d, 0.12, 0.13, 1400);
          this.playTone(200, 0.07, 'triangle', 0.07, 120, d, 0, bus);
        }
        if (pos % 2 === 0) this.noiseHit(ctx, bus, d, pos === 14 ? 0.1 : 0.035, pos === 14 ? 0.045 : 0.03, 6500);

        if (pos % 2 === 0) {
          const root = bass[bar];
          tone(root + (pos % 4 === 2 ? 12 : 0), stepTime * 1.7, 'triangle', 0.17);
          if (battle && pos % 4 === 0) tone(root + 12, stepTime * 2.2, 'sawtooth', 0.045);
        }
        if (pos % 4 === 2) chords[bar].forEach((m) => tone(m, 0.07, 'square', 0.03));
        if (battle && (pos === 0 || pos === 8)) {
          chords[bar].forEach((note) => this.playBrass(ctx, bus, note, d, stepTime * 4, 0.045));
        }

        const note = pos % 2 === 0 ? melody[Math.floor(step / 2) % melody.length] : 0;
        if (note) {
          tone(note, stepTime * 1.8, 'square', 0.045);
          tone(note, stepTime * 1.8, 'triangle', 0.08);
        }
        next += stepTime;
        step++;
      }
    };
    schedule();
    this.musicTimer = window.setInterval(schedule, 100);
  }

  // Dark-fantasy fight theme: 162 bpm, A minor (harmonic), 8-bar loop with double-kick, snare, hats,
  // driving saw bass, distorted gallop riff, minor power chords and a lead line in the second half.
  private startFightMusic(ctx: AudioContext, master: GainNode) {
    const stepTime = 60 / 162 / 4;
    const BASS = [33, 33, 29, 31, 33, 33, 26, 28]; // Am Am F G | Am Am Dm E
    const CHORDS = [
      [57, 60, 64], [57, 60, 64], [53, 57, 60], [55, 59, 62],
      [57, 60, 64], [57, 60, 64], [50, 53, 57], [52, 56, 59],
    ];
    // Lead (eighth notes per bar, 0 = rest) – only bars 4-7 for variation.
    const LEAD: number[][] = [
      [], [], [], [],
      [81, 0, 80, 81, 84, 0, 81, 0],
      [81, 0, 79, 81, 76, 0, 79, 0],
      [77, 0, 81, 77, 74, 0, 77, 81],
      [80, 0, 83, 80, 76, 80, 83, 88],
    ];
    const bus = ctx.createGain();
    bus.gain.value = 0.62;
    bus.connect(master);
    this.musicBus = bus;

    // Distortion chain for the guitar-like voices.
    const shaper = ctx.createWaveShaper();
    const curve = new Float32Array(1024);
    for (let i = 0; i < curve.length; i++) {
      const x = (i / (curve.length - 1)) * 2 - 1;
      curve[i] = Math.tanh(x * 5);
    }
    shaper.curve = curve;
    shaper.oversample = '2x';
    const tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = 2600;
    const guitarGain = ctx.createGain();
    guitarGain.gain.value = 0.55;
    shaper.connect(tone).connect(guitarGain).connect(bus);

    let step = 0;
    let next = ctx.currentTime + 0.05;
    const schedule = () => {
      if (ctx.state !== 'running') return;
      if (next < ctx.currentTime) next = ctx.currentTime + 0.05;
      while (next < ctx.currentTime + 0.4) {
        const d = Math.max(0, next - ctx.currentTime);
        const pos = step % 16;
        const bar = Math.floor(step / 16) % 8;
        const root = BASS[bar];
        const fill = bar === 7 && pos >= 12;

        // Kick: heavy on the 1, double-kick pattern, busier in the second half.
        const kickSteps = bar < 4 ? [0, 3, 6, 8, 11] : [0, 2, 3, 6, 8, 10, 11, 14];
        if (kickSteps.includes(pos) && !fill) {
          this.playTone(150, 0.12, 'sine', 0.3, 40, d, 0, bus);
          this.noiseHit(ctx, bus, d, 0.015, 0.05, 3000);
        }
        // Snare on 2 and 4, with a roll fill on the last beat of the loop.
        if (pos === 4 || pos === 12 || fill) {
          this.noiseHit(ctx, bus, d, 0.14, fill ? 0.09 + (pos - 12) * 0.012 : 0.13, 1500);
          this.playTone(220, 0.08, 'triangle', 0.08, 130, d, 0, bus);
        }
        // Hi-hat eighths, accented open hat on the off-beat in the second half.
        if (pos % 2 === 0) {
          const open = bar >= 4 && pos % 4 === 2;
          this.noiseHit(ctx, bus, d, open ? 0.09 : 0.03, open ? 0.04 : 0.028, 7000);
        }
        // Crash at the start of the loop and of the second half.
        if (pos === 0 && (bar === 0 || bar === 4)) this.noiseHit(ctx, bus, d, 0.9, 0.05, 4500);

        // Driving saw bass: eighths, octave jump on the gallop.
        if (pos % 2 === 0 && !fill) {
          const up = pos % 8 === 6 ? 12 : 0;
          this.playTone(midiHz(root + up), stepTime * 1.8, 'sawtooth', 0.085, undefined, d, 0, bus);
          this.playTone(midiHz(root), stepTime * 1.8, 'sine', 0.12, undefined, d, 0, bus);
        }

        // Gallop riff (palm-muted, distorted): x . x x pattern on the root, accent riff on the 3rd beat.
        const gallop = [0, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14];
        if (gallop.includes(pos) && !fill) {
          const accent = pos === 0 || pos === 8;
          const lift = pos === 14 ? 3 : pos === 6 ? 7 : 0;
          this.playTone(midiHz(root + 24 + lift), stepTime * (accent ? 2.4 : 0.9), 'sawtooth',
            accent ? 0.16 : 0.11, undefined, d, 0, shaper as unknown as GainNode);
        }
        // Minor power chords sustained on beats 1 and 3 (dark pad under the riff).
        if (pos === 0 || pos === 8) {
          CHORDS[bar].forEach((m) =>
            this.playTone(midiHz(m), stepTime * 6, 'sawtooth', 0.04, undefined, d, 0, shaper as unknown as GainNode));
          CHORDS[bar].forEach((m) =>
            this.playTone(midiHz(m), stepTime * 6, 'triangle', 0.035, undefined, d, 0, bus));
        }
        // Lead line.
        const lead = LEAD[bar];
        if (lead.length && pos % 2 === 0) {
          const note = lead[pos / 2];
          if (note) {
            this.playTone(midiHz(note), stepTime * 1.9, 'square', 0.035, undefined, d, 0, bus);
            this.playTone(midiHz(note), stepTime * 1.9, 'sawtooth', 0.05, undefined, d, 0, shaper as unknown as GainNode);
          }
        }
        next += stepTime;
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

  private playBrass(
    ctx: AudioContext,
    out: GainNode,
    midi: number,
    delay: number,
    dur: number,
    vol: number,
    pan = 0,
  ) {
    const start = ctx.currentTime + delay;
    const freq = midiHz(midi);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 1.4;
    filter.frequency.setValueAtTime(650, start);
    filter.frequency.exponentialRampToValueAtTime(Math.min(4200, freq * 4.5), start + 0.045);
    filter.frequency.exponentialRampToValueAtTime(Math.max(800, freq * 2.2), start + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(vol, start + 0.022);
    gain.gain.setTargetAtTime(vol * 0.72, start + 0.06, 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    const dest: AudioNode = pan && typeof ctx.createStereoPanner === 'function'
      ? (() => {
          const p = ctx.createStereoPanner();
          p.pan.value = pan;
          p.connect(out);
          return p;
        })()
      : out;
    filter.connect(gain).connect(dest);

    [-4.5, 4.5].forEach((cents) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, start);
      osc.detune.setValueAtTime(cents, start);
      osc.connect(filter);
      osc.start(start);
      osc.stop(start + dur + 0.03);
    });
    // Sub-warmth fundamental
    const sub = ctx.createOscillator();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(freq, start);
    sub.connect(gain);
    sub.start(start);
    sub.stop(start + dur + 0.03);
  }

  private playHandclap(ctx: AudioContext, out: GainNode, delay: number, vol = 0.11) {
    if (!this.musicNoise) {
      const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      this.musicNoise = buffer;
    }
    // Classic multi-tap stadium handclap envelope
    [0, 0.011, 0.023].forEach((tap, idx) => {
      const t = ctx.currentTime + delay + tap;
      const dur = idx === 2 ? 0.11 : 0.018;
      const src = ctx.createBufferSource();
      src.buffer = this.musicNoise;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1450;
      bp.Q.value = 1.6;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(vol * (idx === 2 ? 1 : 0.72), t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(bp).connect(gain).connect(out);
      src.start(t, Math.random() * 0.4);
      src.stop(t + dur + 0.02);
    });
  }

  private playRefereeWhistle(ctx: AudioContext, out: GainNode, delay = 0, dur = 0.34, vol = 0.11) {
    const start = ctx.currentTime + delay;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(vol, start + 0.018);
    gain.gain.setValueAtTime(vol * 0.9, start + dur - 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    gain.connect(out);

    // Pea-whistle FM trill
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 38;
    lfoGain.gain.value = 65;
    lfo.connect(lfoGain);
    lfo.start(start);
    lfo.stop(start + dur + 0.02);

    [2780, 2940].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, start);
      lfoGain.connect(osc.frequency);
      const subGain = ctx.createGain();
      subGain.gain.value = idx === 0 ? 0.65 : 0.35;
      osc.connect(subGain).connect(gain);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    });
  }

  playTugVictory() {
    this.stopMusic();
    const ctx = this.getContext();
    if (!ctx || !this.master) return;

    const bus = ctx.createGain();
    bus.gain.value = 0.62;
    bus.connect(this.master);
    this.musicBus = bus;

    const bell = (midi: number, at: number, dur: number, vol = 0.09, pan = 0) => {
      this.playTone(midiHz(midi), dur, 'triangle', vol, undefined, at, pan, bus);
      this.playTone(midiHz(midi + 12), dur * 0.65, 'sine', vol * 0.45, undefined, at, pan, bus);
    };

    // 1. Referee finish whistle + crisp snare drumroll build-up (0.00s - 0.36s)
    this.playRefereeWhistle(ctx, bus, 0, 0.34, 0.1);
    [0.04, 0.11, 0.17, 0.23, 0.28, 0.33].forEach((at, i) => {
      this.noiseHit(ctx, bus, at, 0.055, 0.06 + i * 0.014, 1500);
    });

    // 2. Heroic Championship Brass Fanfare: C -> Ab -> Bb -> C Major Add9! (0.36s - 2.65s)
    const fanfareLead: Array<[number, number, number, number]> = [
      [67, 0.36, 0.11, 0.13], // G4 pickup
      [72, 0.47, 0.11, 0.14], // C5
      [76, 0.58, 0.11, 0.15], // E5
      [79, 0.70, 0.38, 0.18], // G5! (C Major)
      [80, 1.12, 0.24, 0.18], // Ab5! (Ab Major epic lift)
      [75, 1.37, 0.13, 0.15], // Eb5
      [80, 1.50, 0.14, 0.17], // Ab5
      [82, 1.65, 0.24, 0.19], // Bb5! (Bb Major climb)
      [77, 1.90, 0.13, 0.16], // F5
      [82, 2.03, 0.14, 0.18], // Bb5
      [84, 2.18, 0.85, 0.22], // C6!! GRAND CHAMPIONSHIP HOLD!
    ];
    fanfareLead.forEach(([m, at, dur, vol]) => {
      this.playBrass(ctx, bus, m, at, dur, vol);
      bell(m, at, dur * 0.9, vol * 0.52);
    });

    // Rich epic brass chord hits + timpani bass punches under the fanfare
    const fanfareChords: Array<[number[], number, number, number]> = [
      [[48, 60, 64, 67], 0.70, 0.40, 0.075],         // C Major
      [[44, 56, 60, 63, 68], 1.12, 0.50, 0.075],     // Ab Major
      [[46, 58, 62, 65, 70], 1.65, 0.50, 0.08],      // Bb Major
      [[48, 55, 60, 64, 67, 74], 2.18, 0.95, 0.085], // C Major Add9
    ];
    fanfareChords.forEach(([notes, at, dur, vol]) => {
      this.playTone(midiHz(notes[0]), 0.28, 'sine', 0.26, midiHz(notes[0] - 7), at, 0, bus); // timpani boom
      this.noiseHit(ctx, bus, at, 0.16, 0.11, 1800);
      notes.slice(1).forEach((m, idx) => {
        this.playBrass(ctx, bus, m, at, dur, vol, (idx % 2 === 0 ? -1 : 1) * 0.22);
      });
    });

    // Shimmering cymbal + warm stadium crowd applause swell + glockenspiel sparkle run on C6 climax!
    this.noiseHit(ctx, bus, 2.18, 0.95, 0.12, 4200);
    this.playEvolutionNoise(ctx, bus, 2.15, 0.22, 0.95, 0.14, 950, 1850);
    [84, 88, 91, 95, 96].forEach((m, i) => {
      bell(m, 2.26 + i * 0.085, 0.48, 0.085, (i - 2) * 0.18);
    });

    // 3. Seamless transition into Upbeat Sports-Day Celebration Loop (148 BPM) starting at 3.05s!
    const vicStep = 60 / 148 / 4; // 16th note at 148 BPM
    let step = 0;
    let next = ctx.currentTime + 3.05;
    const schedule = () => {
      if (this.musicBus !== bus) return;
      while (next < ctx.currentTime + 0.4) {
        const d = Math.max(0, next - ctx.currentTime);
        const pos = step % 16;
        const bar = Math.floor(step / 16) % 8;

        // Festive stadium drums + rhythmic handclaps!
        if (pos % 4 === 0) this.playTone(138, 0.11, 'sine', 0.23, 46, d, 0, bus);
        if (pos === 4 || pos === 12) {
          this.playHandclap(ctx, bus, d, 0.11);
          this.noiseHit(ctx, bus, d, 0.09, 0.08, 1700);
        }
        if (bar % 2 === 1 && pos === 14) {
          this.playHandclap(ctx, bus, d, 0.075);
        }
        if (pos % 2 === 0) {
          this.noiseHit(ctx, bus, d, pos % 4 === 2 ? 0.055 : 0.03, pos % 4 === 2 ? 0.04 : 0.025, 6800);
        }

        // Bouncy octave festival bass
        if (pos % 2 === 0) {
          const root = VICTORY_BASS[bar];
          const pitch = root + (pos % 4 === 2 ? 12 : 0);
          this.playTone(midiHz(pitch), vicStep * 1.75, 'triangle', 0.17, undefined, d, 0, bus);
        }

        // Warm off-beat celebratory brass chord stabs
        if (pos === 2 || pos === 6 || pos === 10 || pos === 14) {
          VICTORY_CHORDS[bar].forEach((m, idx) => {
            this.playTone(midiHz(m), vicStep * 1.4, 'triangle', 0.042, undefined, d, (idx - 1.5) * 0.15, bus);
          });
        }

        // Joyful brass + glockenspiel victory melody
        const note = pos % 2 === 0 ? VICTORY_MELODY[Math.floor(step / 2) % VICTORY_MELODY.length] : 0;
        if (note) {
          this.playBrass(ctx, bus, note, d, vicStep * 1.9, 0.105, -0.08);
          bell(note, d, vicStep * 2.1, 0.075, 0.12);
        }

        next += vicStep;
        step++;
      }
    };
    this.musicTimer = window.setInterval(schedule, 100);
  }

  playTugDraw() {
    this.stopMusic();
    const ctx = this.getContext();
    if (!ctx || !this.master) return;
    this.playRefereeWhistle(ctx, this.master, 0, 0.32, 0.1);
    [[72, 0.36, 0.16], [76, 0.52, 0.16], [79, 0.68, 0.18], [84, 0.88, 0.55]].forEach(([m, at, dur]) => {
      this.playBrass(ctx, this.master!, m, at, dur, 0.12);
      this.playTone(midiHz(m + 12), dur * 0.8, 'sine', 0.05, undefined, at);
    });
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      this.playTone(f, i === 3 ? 0.45 : 0.15, 'triangle', 0.15, undefined, i * 0.11);
    });
  }
}

export const soundManager = new SoundManager();
