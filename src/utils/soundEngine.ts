import { ChapterId } from '../data/videoScript';

// Broadcast Web Audio SFX + Dynamic Cinematic Documentary Soundtrack Engine

interface MusicState {
  playing: boolean;
  enabled: boolean;
  volume: number; // 0..1
  chapterId: ChapterId;
  visualCue: string;
  playbackRate: number;
}

const NOTE_FREQ: Record<string, number> = {
  F1: 43.65,
  G1: 49.0,
  Ab1: 51.91,
  Bb1: 58.27,
  C2: 65.41,
  D2: 73.42,
  Eb2: 77.78,
  F2: 87.31,
  G2: 98.0,
  Ab2: 103.83,
  Bb2: 116.54,
  C3: 130.81,
  D3: 146.83,
  Eb3: 155.56,
  F3: 174.61,
  G3: 196.0,
  Ab3: 207.65,
  Bb3: 233.08,
  B3: 246.94,
  C4: 261.63,
  D4: 293.66,
  Eb4: 311.13,
  F4: 349.23,
  G4: 392.0,
  Ab4: 415.3,
  Bb4: 466.16,
  C5: 523.25,
  D5: 587.33,
  Eb5: 622.25,
  F5: 698.46,
  G5: 783.99,
};

interface ChordBar {
  bass: string;
  pad: string[];
  arp: string[];
}

// Tense / Analytical C-minor documentary progression
const MINOR_PROGRESSION: ChordBar[] = [
  {
    bass: 'C2',
    pad: ['C3', 'G3', 'Bb3', 'Eb4'],
    arp: ['G4', 'Eb4', 'D4', 'C4', 'G4', 'Bb4', 'Eb4', 'D4'],
  },
  {
    bass: 'Ab1',
    pad: ['Ab2', 'Eb3', 'G3', 'C4'],
    arp: ['Eb4', 'C4', 'G4', 'Eb4', 'C5', 'G4', 'Eb4', 'C4'],
  },
  {
    bass: 'F1',
    pad: ['F2', 'C3', 'Ab3', 'Eb4'],
    arp: ['Ab4', 'Eb4', 'C4', 'G4', 'F4', 'Eb4', 'C4', 'G3'],
  },
  {
    bass: 'G1',
    pad: ['G2', 'D3', 'B3', 'F4'],
    arp: ['D4', 'G4', 'F4', 'D4', 'B3', 'D4', 'G4', 'F4'],
  },
];

// Uplifting / Anthemic Eb-major resolution for final verdict & outro
const TRIUMPH_PROGRESSION: ChordBar[] = [
  {
    bass: 'Eb2',
    pad: ['Eb3', 'Bb3', 'D4', 'G4'],
    arp: ['Bb4', 'G4', 'F4', 'Eb4', 'Bb4', 'D5', 'G4', 'F4'],
  },
  {
    bass: 'Bb1',
    pad: ['Bb2', 'F3', 'C4', 'D4'],
    arp: ['F4', 'D4', 'C4', 'Bb3', 'F4', 'Bb4', 'D4', 'C4'],
  },
  {
    bass: 'C2',
    pad: ['C3', 'G3', 'Bb3', 'Eb4'],
    arp: ['G4', 'Eb4', 'D4', 'C4', 'G4', 'Bb4', 'Eb4', 'D4'],
  },
  {
    bass: 'Ab1',
    pad: ['Ab2', 'Eb3', 'G3', 'C4'],
    arp: ['Eb4', 'C4', 'G4', 'Eb4', 'C5', 'Bb4', 'G4', 'Eb4'],
  },
];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private musicMasterGain: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private musicDryGain: GainNode | null = null;
  private musicWetGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private schedulerTimer: number | null = null;
  private nextStepTime = 0;
  private currentStep = 0; // 8 eighth-note steps per bar * 4 bars = 32 steps
  private isMusicRunning = false;

  private state: MusicState = {
    playing: false,
    enabled: true,
    volume: 0.65,
    chapterId: 'intro',
    visualCue: 'intro-hook',
    playbackRate: 1,
  };

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private createHallImpulse(ctx: AudioContext): AudioBuffer {
    const duration = 2.4;
    const length = Math.floor(ctx.sampleRate * duration);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const t = i / length;
        const env = Math.pow(1 - t, 2.7);
        const white = (Math.random() * 2 - 1) * env;
        // One-pole lowpass so hall reverb tail feels warm and velvety
        lp = lp * 0.72 + white * 0.28;
        data[i] = lp * 0.85;
      }
    }
    return impulse;
  }

  private ensureMusicBus(): AudioContext | null {
    const ctx = this.ensureContext();
    if (!ctx) return null;

    if (!this.noiseBuffer) {
      this.noiseBuffer = this.createNoiseBuffer(ctx);
    }

    if (!this.musicMasterGain) {
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-16, ctx.currentTime);
      compressor.knee.setValueAtTime(18, ctx.currentTime);
      compressor.ratio.setValueAtTime(3.5, ctx.currentTime);
      compressor.attack.setValueAtTime(0.015, ctx.currentTime);
      compressor.release.setValueAtTime(0.25, ctx.currentTime);

      // Gentle vocal pocket EQ dip around 2.3 kHz so narrator voice cuts cleanly through
      const vocalPocket = ctx.createBiquadFilter();
      vocalPocket.type = 'peaking';
      vocalPocket.frequency.setValueAtTime(2350, ctx.currentTime);
      vocalPocket.Q.setValueAtTime(0.9, ctx.currentTime);
      vocalPocket.gain.setValueAtTime(-4.5, ctx.currentTime);

      // Warm overall tone lowpass
      const toneFilter = ctx.createBiquadFilter();
      toneFilter.type = 'lowpass';
      toneFilter.frequency.setValueAtTime(3600, ctx.currentTime);
      toneFilter.Q.setValueAtTime(0.6, ctx.currentTime);

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, ctx.currentTime);

      const dry = ctx.createGain();
      dry.gain.setValueAtTime(0.75, ctx.currentTime);

      const wet = ctx.createGain();
      wet.gain.setValueAtTime(0.42, ctx.currentTime);

      const reverb = ctx.createConvolver();
      reverb.buffer = this.createHallImpulse(ctx);

      dry.connect(toneFilter);
      wet.connect(reverb);
      reverb.connect(toneFilter);

      toneFilter.connect(vocalPocket);
      vocalPocket.connect(compressor);
      compressor.connect(master);
      master.connect(ctx.destination);

      this.musicFilter = toneFilter;
      this.musicDryGain = dry;
      this.musicWetGain = wet;
      this.reverbNode = reverb;
      this.musicMasterGain = master;
    }

    return ctx;
  }

  public updateMusicState(next: Partial<MusicState>) {
    this.state = { ...this.state, ...next };
    const shouldPlay = this.state.playing && this.state.enabled && this.state.volume > 0.01;

    if (shouldPlay && !this.isMusicRunning) {
      this.startMusicLoop();
    } else if (!shouldPlay && this.isMusicRunning) {
      this.stopMusicLoop();
    }

    if (this.ctx && this.musicMasterGain && this.musicFilter) {
      const now = this.ctx.currentTime;
      const targetGain = shouldPlay ? 0.05 + this.state.volume * 0.23 : 0.0001;
      this.musicMasterGain.gain.cancelScheduledValues(now);
      this.musicMasterGain.gain.setTargetAtTime(targetGain, now, shouldPlay ? 0.35 : 0.18);

      // Subtle nostalgic vinyl filter during 1960s B&W segment
      const isVintage = this.state.visualCue === 'camp-bw';
      this.musicFilter.frequency.setTargetAtTime(isVintage ? 1150 : 3800, now, 0.4);
    }
  }

  private startMusicLoop() {
    const ctx = this.ensureMusicBus();
    if (!ctx) return;

    this.isMusicRunning = true;
    this.nextStepTime = ctx.currentTime + 0.05;

    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
    }

    this.schedulerTimer = window.setInterval(() => {
      if (!this.isMusicRunning || !this.ctx) return;
      const lookahead = 0.22;
      while (this.nextStepTime < this.ctx.currentTime + lookahead) {
        this.scheduleStep(this.currentStep, this.nextStepTime);
        const tempoBpm = this.getCurrentBpm();
        const eighthDuration = (60 / tempoBpm / 2) / Math.max(0.8, this.state.playbackRate);
        this.nextStepTime += eighthDuration;
        this.currentStep = (this.currentStep + 1) % 32;
      }
    }, 80);
  }

  private stopMusicLoop() {
    this.isMusicRunning = false;
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    if (this.ctx && this.musicMasterGain) {
      const now = this.ctx.currentTime;
      this.musicMasterGain.gain.cancelScheduledValues(now);
      this.musicMasterGain.gain.setTargetAtTime(0.0001, now, 0.16);
    }
  }

  private getCurrentBpm(): number {
    if (this.state.chapterId === 'desempate' || this.state.chapterId === 'intro') {
      return 96;
    }
    if (this.state.visualCue === 'ver-winner' || this.state.chapterId === 'outro') {
      return 88;
    }
    return 92;
  }

  private scheduleStep(step: number, time: number) {
    if (!this.ctx || !this.musicDryGain || !this.musicWetGain) return;

    const barIndex = Math.floor(step / 8) % 4;
    const stepInBar = step % 8; // 0..7 (8th notes)

    const isTriumph =
      this.state.visualCue === 'ver-winner' ||
      this.state.visualCue === 'ver-nuance' ||
      this.state.visualCue === 'ver-margin' ||
      this.state.chapterId === 'outro';

    const isHighTension =
      this.state.chapterId === 'intro' ||
      this.state.chapterId === 'desempate' ||
      this.state.chapterId === 'trinta_anos';

    const progression = isTriumph ? TRIUMPH_PROGRESSION : MINOR_PROGRESSION;
    const chord = progression[barIndex];
    const tempoBpm = this.getCurrentBpm();
    const eighth = 60 / tempoBpm / 2 / Math.max(0.8, this.state.playbackRate);
    const barDuration = eighth * 8;

    // 1. Start of each bar: Lush warm stereo analog pad + deep sub-bass
    if (stepInBar === 0) {
      this.triggerSubBass(NOTE_FREQ[chord.bass], time, barDuration * 0.96);
      chord.pad.forEach((note, idx) => {
        this.triggerWarmPad(NOTE_FREQ[note], time, barDuration * 1.05, idx % 2 === 0 ? -4 : 4);
      });
    }

    // 2. Soft felt-piano / Rhodes documentary motif on selected 8th-note steps
    const arpActiveSteps = isHighTension ? [0, 2, 3, 4, 6, 7] : [0, 2, 4, 6];
    if (arpActiveSteps.includes(stepInBar)) {
      const noteName = chord.arp[stepInBar % chord.arp.length];
      const freq = NOTE_FREQ[noteName];
      if (freq) {
        const velocity = stepInBar === 0 || stepInBar === 4 ? 0.14 : 0.085;
        this.triggerFeltPianoNote(freq, time, eighth * 2.4, velocity);
      }
    }

    // 3. Muted cinematic heartbeat kick
    const kickSteps = isHighTension ? [0, 3, 4] : [0, 4];
    if (kickSteps.includes(stepInBar)) {
      this.triggerMutedKick(time, stepInBar === 0 ? 0.42 : 0.26);
    }

    // 4. Precision broadcast tick / soft brushed shaker on off-beats
    if (stepInBar % 2 === 1 || (isHighTension && stepInBar === 6)) {
      this.triggerSoftTick(time, stepInBar === 2 || stepInBar === 6 ? 0.045 : 0.025);
    }

    // 5. Subtle 1960s vinyl crackle grain when in camp-bw
    if (this.state.visualCue === 'camp-bw' && stepInBar % 3 === 0) {
      this.triggerSoftTick(time + Math.random() * 0.08, 0.018);
    }
  }

  private triggerSubBass(freq: number, time: number, duration: number) {
    if (!this.ctx || !this.musicDryGain) return;
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, time);

    const osc2Gain = this.ctx.createGain();
    osc2Gain.gain.setValueAtTime(0.18, time);

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(160, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.42, time + 0.09);
    gain.gain.setValueAtTime(0.36, time + duration * 0.7);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(lp);
    osc2.connect(osc2Gain);
    osc2Gain.connect(lp);
    lp.connect(gain);
    gain.connect(this.musicDryGain);

    osc.start(time);
    osc2.start(time);
    osc.stop(time + duration + 0.05);
    osc2.stop(time + duration + 0.05);
  }

  private triggerWarmPad(freq: number, time: number, duration: number, detuneCents: number) {
    if (!this.ctx || !this.musicDryGain || !this.musicWetGain) return;
    const osc = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);
    osc.detune.setValueAtTime(detuneCents, time);

    // Warm dark pad filter swell
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(340, time);
    lp.frequency.linearRampToValueAtTime(720, time + duration * 0.45);
    lp.frequency.linearRampToValueAtTime(420, time + duration);
    lp.Q.setValueAtTime(0.8, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.058, time + duration * 0.25);
    gain.gain.setValueAtTime(0.048, time + duration * 0.72);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(lp);
    lp.connect(gain);
    gain.connect(this.musicDryGain);
    gain.connect(this.musicWetGain);

    osc.start(time);
    osc.stop(time + duration + 0.05);
  }

  private triggerFeltPianoNote(freq: number, time: number, duration: number, velocity: number) {
    if (!this.ctx || !this.musicDryGain || !this.musicWetGain) return;
    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const overtoneGain = this.ctx.createGain();
    const lp = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2, time);
    overtoneGain.gain.setValueAtTime(0.22, time);
    overtoneGain.gain.exponentialRampToValueAtTime(0.01, time + 0.18);

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1600, time);
    lp.frequency.exponentialRampToValueAtTime(520, time + duration);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(velocity, time + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(lp);
    overtone.connect(overtoneGain);
    overtoneGain.connect(lp);
    lp.connect(gain);

    gain.connect(this.musicDryGain);
    gain.connect(this.musicWetGain);

    osc.start(time);
    overtone.start(time);
    osc.stop(time + duration + 0.05);
    overtone.stop(time + duration + 0.05);
  }

  private triggerMutedKick(time: number, level: number) {
    if (!this.ctx || !this.musicDryGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(112, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.11);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(level, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.24);

    osc.connect(gain);
    gain.connect(this.musicDryGain);

    osc.start(time);
    osc.stop(time + 0.26);
  }

  private triggerSoftTick(time: number, level: number) {
    if (!this.ctx || !this.noiseBuffer || !this.musicDryGain || !this.musicWetGain) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(3400, time);
    bp.Q.setValueAtTime(2.5, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(level, time + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.04);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.musicDryGain);
    gain.connect(this.musicWetGain);

    src.start(time);
    src.stop(time + 0.05);
  }

  public playBeatTick(enabled: boolean) {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.055);

    gain.gain.setValueAtTime(0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  public playPointChime(enabled: boolean) {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99]; // C5, E5, G5 broadcast chord
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.07);

      gain.gain.setValueAtTime(0.0001, now + idx * 0.07);
      gain.gain.linearRampToValueAtTime(0.09, now + idx * 0.07 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.07 + 0.42);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.45);
    });
  }

  public playChapterTransition(enabled: boolean) {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.16);

    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  }
}

export const soundEngine = new SoundEngine();

export function speakPortuguese(text: string, rate: number, enabled: boolean) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  if (!enabled) return;

  const utterance = new SpeechSynthesisUtterance(text);
  const voices = window.speechSynthesis.getVoices();
  const ptPT = voices.find((v) => v.lang.toLowerCase() === 'pt-pt');
  const ptAny = voices.find((v) => v.lang.toLowerCase().startsWith('pt'));

  if (ptPT) {
    utterance.voice = ptPT;
    utterance.lang = ptPT.lang;
  } else if (ptAny) {
    utterance.voice = ptAny;
    utterance.lang = ptAny.lang;
  } else {
    utterance.lang = 'pt-PT';
  }

  utterance.rate = Math.min(1.45, Math.max(0.95, rate * 1.05));
  utterance.pitch = 1.0;
  window.speechSynthesis.speak(utterance);
}

export function stopPortugueseSpeech() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
}
