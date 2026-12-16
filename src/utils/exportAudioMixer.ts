import {
  CHAPTERS,
  SCRIPT_BEATS,
  getBeatAtTime,
  getChapterAtTime,
} from '../data/videoScript';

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

export interface AudioMixOptions {
  narrationUrl: string;
  startTime: number;
  endTime: number;
  includeNarration: boolean;
  includeMusic: boolean;
  musicVolume: number;
  sampleRate?: number;
  signal?: AbortSignal;
  onProgress?: (ratio: number, label: string) => void;
}

export interface MixedStereoPcm {
  left: Float32Array;
  right: Float32Array;
  sampleRate: number;
  length: number;
}

interface DecodedNarrationCacheEntry {
  channels: Float32Array[];
  sampleRate: number;
  duration: number;
}

const NARRATION_CACHE = new Map<string, DecodedNarrationCacheEntry>();

// Fast 4096-entry sine wavetable for zero-Math.sin synthesis
const SIN_SIZE = 4096;
const SIN_MASK = SIN_SIZE - 1;
const SIN_TABLE = new Float32Array(SIN_SIZE);
for (let i = 0; i < SIN_SIZE; i++) {
  SIN_TABLE[i] = Math.sin((i / SIN_SIZE) * Math.PI * 2);
}

function fastSin(phase01: number): number {
  return SIN_TABLE[((phase01 * SIN_SIZE) | 0) & SIN_MASK];
}

function fastTri(phase01: number): number {
  const p = phase01 - Math.floor(phase01);
  return 1 - 4 * Math.abs(p - 0.5);
}

function fastSaw(phase01: number): number {
  const p = phase01 - Math.floor(phase01);
  return 2 * p - 1;
}

function yieldToUi(): Promise<void> {
  return new Promise((r) => setTimeout(r, 0));
}

function checkAbort(signal?: AbortSignal) {
  if (signal?.aborted) {
    throw new DOMException('Exportação cancelada pelo utilizador.', 'AbortError');
  }
}

/**
 * Direct RIFF/WAVE PCM decoder (16-bit, 24-bit, 32-bit int/float) so large WAV
 * files decode in ~20ms without AudioContext decodeAudioData overhead.
 */
function tryParseWavPcm(arrayBuffer: ArrayBuffer): DecodedNarrationCacheEntry | null {
  if (arrayBuffer.byteLength < 44) return null;
  const view = new DataView(arrayBuffer);

  // "RIFF" and "WAVE"
  if (view.getUint32(0, false) !== 0x52494646 || view.getUint32(8, false) !== 0x57415645) {
    return null;
  }

  let audioFormat = 0;
  let numChannels = 0;
  let sampleRate = 0;
  let bitsPerSample = 0;
  let dataOffset = -1;
  let dataSize = 0;

  let offset = 12;
  const len = arrayBuffer.byteLength;
  while (offset + 8 <= len) {
    const chunkId = view.getUint32(offset, false);
    const chunkSize = view.getUint32(offset + 4, true);
    const body = offset + 8;

    if (chunkId === 0x666d7420 && chunkSize >= 16) {
      // "fmt "
      audioFormat = view.getUint16(body, true);
      numChannels = view.getUint16(body + 2, true);
      sampleRate = view.getUint32(body + 4, true);
      bitsPerSample = view.getUint16(body + 14, true);
    } else if (chunkId === 0x64617461) {
      // "data"
      dataOffset = body;
      dataSize = Math.min(chunkSize, len - body);
      break;
    }

    offset = body + chunkSize + (chunkSize & 1);
  }

  if (
    dataOffset < 0 ||
    numChannels < 1 ||
    numChannels > 2 ||
    sampleRate <= 0 ||
    (audioFormat !== 1 && audioFormat !== 3)
  ) {
    return null;
  }

  const bytesPerSample = bitsPerSample >> 3;
  if (bytesPerSample < 2 || bytesPerSample > 4) return null;

  const frameStride = bytesPerSample * numChannels;
  const numFrames = Math.floor(dataSize / frameStride);
  const channels: Float32Array[] = [];
  for (let c = 0; c < numChannels; c++) {
    channels.push(new Float32Array(numFrames));
  }

  if (audioFormat === 1 && bitsPerSample === 16) {
    // Fast path for standard 16-bit PCM WAV (mono or stereo)
    const int16 = new Int16Array(arrayBuffer, dataOffset, numFrames * numChannels);
    const scale = 1 / 32768;
    if (numChannels === 1) {
      const ch0 = channels[0];
      for (let i = 0; i < numFrames; i++) {
        ch0[i] = int16[i] * scale;
      }
    } else {
      const ch0 = channels[0];
      const ch1 = channels[1];
      for (let i = 0, j = 0; i < numFrames; i++, j += 2) {
        ch0[i] = int16[j] * scale;
        ch1[i] = int16[j + 1] * scale;
      }
    }
  } else if (audioFormat === 3 && bitsPerSample === 32) {
    for (let i = 0; i < numFrames; i++) {
      for (let c = 0; c < numChannels; c++) {
        channels[c][i] = view.getFloat32(dataOffset + i * frameStride + c * 4, true);
      }
    }
  } else if (audioFormat === 1 && bitsPerSample === 24) {
    const bytes = new Uint8Array(arrayBuffer, dataOffset, numFrames * frameStride);
    const scale = 1 / 8388608;
    for (let i = 0; i < numFrames; i++) {
      for (let c = 0; c < numChannels; c++) {
        const idx = i * frameStride + c * 3;
        let val = bytes[idx] | (bytes[idx + 1] << 8) | (bytes[idx + 2] << 16);
        if (val & 0x800000) val |= ~0xffffff;
        channels[c][i] = val * scale;
      }
    }
  } else {
    return null;
  }

  return {
    channels,
    sampleRate,
    duration: numFrames / sampleRate,
  };
}

async function loadNarrationPcm(
  url: string,
  signal?: AbortSignal
): Promise<DecodedNarrationCacheEntry> {
  const cached = NARRATION_CACHE.get(url);
  if (cached) return cached;

  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error('Não foi possível carregar o áudio da narração.');
  }
  const arrayBuf = await response.arrayBuffer();
  checkAbort(signal);

  const parsed = tryParseWavPcm(arrayBuf);
  if (parsed) {
    NARRATION_CACHE.set(url, parsed);
    return parsed;
  }

  // Fallback for compressed formats (MP3/AAC/OGG)
  const offline = new OfflineAudioContext(2, 1024, 48000);
  const decoded = await offline.decodeAudioData(arrayBuf);
  const channels: Float32Array[] = [];
  for (let c = 0; c < decoded.numberOfChannels; c++) {
    channels.push(new Float32Array(decoded.getChannelData(c)));
  }
  const entry: DecodedNarrationCacheEntry = {
    channels,
    sampleRate: decoded.sampleRate,
    duration: decoded.duration,
  };
  NARRATION_CACHE.set(url, entry);
  return entry;
}

/**
 * Fast stereo IIR Schroeder/Freeverb hall reverb applied in-place on wetL/wetR
 */
async function applyFastHallReverb(
  wetL: Float32Array,
  wetR: Float32Array,
  sampleRate: number,
  signal?: AbortSignal
) {
  const n = wetL.length;
  const scale = sampleRate / 44100;
  const combDelaysL = [1116, 1188, 1277, 1356].map((d) => Math.max(16, Math.round(d * scale)));
  const combDelaysR = combDelaysL.map((d) => d + Math.round(23 * scale));
  const allpassDelays = [556, 441].map((d) => Math.max(16, Math.round(d * scale)));

  const bufsL = combDelaysL.map((d) => new Float32Array(d));
  const bufsR = combDelaysR.map((d) => new Float32Array(d));
  const idxL = new Int32Array(4);
  const idxR = new Int32Array(4);
  const lpL = new Float32Array(4);
  const lpR = new Float32Array(4);

  const apBufL = allpassDelays.map((d) => new Float32Array(d));
  const apBufR = allpassDelays.map((d) => new Float32Array(d));
  const apIdxL = new Int32Array(2);
  const apIdxR = new Int32Array(2);

  const feedback = 0.81;
  const damp = 0.34;
  const invDamp = 1 - damp;
  const apFeedback = 0.5;
  const yieldStep = 1_500_000;

  for (let i = 0; i < n; i++) {
    if (i > 0 && i % yieldStep === 0) {
      checkAbort(signal);
      await yieldToUi();
    }

    const inL = wetL[i];
    const inR = wetR[i];
    let outL = 0;
    let outR = 0;

    for (let c = 0; c < 4; c++) {
      const bL = bufsL[c];
      const pL = idxL[c];
      const dL = bL[pL];
      lpL[c] = dL * invDamp + lpL[c] * damp;
      bL[pL] = inL + lpL[c] * feedback;
      idxL[c] = pL + 1 >= bL.length ? 0 : pL + 1;
      outL += dL;

      const bR = bufsR[c];
      const pR = idxR[c];
      const dR = bR[pR];
      lpR[c] = dR * invDamp + lpR[c] * damp;
      bR[pR] = inR + lpR[c] * feedback;
      idxR[c] = pR + 1 >= bR.length ? 0 : pR + 1;
      outR += dR;
    }

    for (let a = 0; a < 2; a++) {
      const aL = apBufL[a];
      const pL = apIdxL[a];
      const dL = aL[pL];
      const yL = -outL + dL;
      aL[pL] = outL + dL * apFeedback;
      apIdxL[a] = pL + 1 >= aL.length ? 0 : pL + 1;
      outL = yL;

      const aR = apBufR[a];
      const pR = apIdxR[a];
      const dR = aR[pR];
      const yR = -outR + dR;
      aR[pR] = outR + dR * apFeedback;
      apIdxR[a] = pR + 1 >= aR.length ? 0 : pR + 1;
      outR = yR;
    }

    wetL[i] = outL * 0.22;
    wetR[i] = outR * 0.22;
  }
}

/**
 * Renders the full stereo audio track (narration + adaptive documentary music + SFX)
 * in pure Float32Array DSP (~1-2 seconds total for an 8-minute documentary) with live progress.
 */
export async function renderOfflineAudioMix(
  opts: AudioMixOptions
): Promise<MixedStereoPcm> {
  const sampleRate = opts.sampleRate ?? 48000;
  const duration = Math.max(0.5, opts.endTime - opts.startTime);
  const totalFrames = Math.ceil(duration * sampleRate);

  checkAbort(opts.signal);

  const outL = new Float32Array(totalFrames);
  const outR = new Float32Array(totalFrames);

  // 1. Narration voice track (fast WAV parse + linear resample + cached)
  if (opts.includeNarration) {
    opts.onProgress?.(0.12, 'A carregar narração...');
    const narration = await loadNarrationPcm(opts.narrationUrl, opts.signal);
    checkAbort(opts.signal);

    const srcCh0 = narration.channels[0];
    const srcCh1 = narration.channels.length > 1 ? narration.channels[1] : srcCh0;
    const srcRate = narration.sampleRate;
    const srcLen = srcCh0.length;

    const safeStart = Math.max(0, Math.min(opts.startTime, narration.duration));
    const availableDur = Math.max(0, Math.min(duration, narration.duration - safeStart));
    const copyFrames = Math.min(totalFrames, Math.floor(availableDur * sampleRate));
    const ratio = srcRate / sampleRate;
    const srcStartSample = safeStart * srcRate;

    const yieldChunk = 2_000_000;
    for (let i = 0; i < copyFrames; i++) {
      if (i > 0 && i % yieldChunk === 0) {
        checkAbort(opts.signal);
        opts.onProgress?.(0.12 + (i / copyFrames) * 0.18, 'A preparar narração...');
        await yieldToUi();
      }
      const pos = srcStartSample + i * ratio;
      const idx = pos | 0;
      if (idx >= srcLen) break;
      const frac = pos - idx;
      const idxNext = idx + 1 < srcLen ? idx + 1 : idx;

      const s0 = srcCh0[idx] + (srcCh0[idxNext] - srcCh0[idx]) * frac;
      const s1 =
        srcCh1 === srcCh0 ? s0 : srcCh1[idx] + (srcCh1[idxNext] - srcCh1[idx]) * frac;

      outL[i] += s0;
      outR[i] += s1;
    }
  }

  // 2. Broadcast point chimes & chapter transition SFX
  if (opts.includeNarration || opts.includeMusic) {
    SCRIPT_BEATS.forEach((beat) => {
      if (beat.scoreFlash && beat.start >= opts.startTime && beat.start < opts.endTime - 0.5) {
        const t = beat.start - opts.startTime;
        const notes = [523.25, 659.25, 783.99];
        notes.forEach((freq, idx) => {
          const startSec = t + idx * 0.07;
          const startIdx = Math.max(0, Math.floor(startSec * sampleRate));
          const len = Math.min(totalFrames - startIdx, Math.floor(0.45 * sampleRate));
          const phaseInc = freq / sampleRate;
          const attackFrames = Math.max(1, Math.floor(0.02 * sampleRate));
          let phase = 0;

          for (let i = 0; i < len; i++) {
            const env =
              i < attackFrames
                ? (i / attackFrames) * 0.085
                : 0.085 * Math.pow(1 - (i - attackFrames) / Math.max(1, len - attackFrames), 2.5);
            const s = fastTri(phase) * env;
            outL[startIdx + i] += s;
            outR[startIdx + i] += s;
            phase += phaseInc;
          }
        });
      }
    });

    CHAPTERS.slice(1).forEach((ch) => {
      if (ch.start > opts.startTime + 0.1 && ch.start < opts.endTime - 0.3) {
        const startSec = ch.start - opts.startTime;
        const startIdx = Math.max(0, Math.floor(startSec * sampleRate));
        const len = Math.min(totalFrames - startIdx, Math.floor(0.24 * sampleRate));
        let phase = 0;
        for (let i = 0; i < len; i++) {
          const u = i / len;
          const freq = 160 * Math.pow(340 / 160, Math.min(1, u / 0.7));
          const env = 0.045 * Math.pow(1 - u, 2.2);
          const s = fastSin(phase) * env;
          outL[startIdx + i] += s;
          outR[startIdx + i] += s;
          phase += freq / sampleRate;
        }
      }
    });
  }

  // 3. Adaptive Cinematic Documentary Background Soundtrack (direct DSP)
  if (opts.includeMusic && opts.musicVolume > 0.01) {
    opts.onProgress?.(0.32, 'A sintetizar banda sonora...');
    await yieldToUi();
    checkAbort(opts.signal);

    const dryL = new Float32Array(totalFrames);
    const dryR = new Float32Array(totalFrames);
    const wetL = new Float32Array(totalFrames);
    const wetR = new Float32Array(totalFrames);

    let t = 0;
    let step = 0;
    let noiseSeed = 0x13579bdf;

    while (t < duration - 0.05) {
      if (step > 0 && step % 128 === 0) {
        checkAbort(opts.signal);
        opts.onProgress?.(
          0.32 + Math.min(1, t / duration) * 0.36,
          'A sintetizar banda sonora...'
        );
        await yieldToUi();
      }

      const absTime = opts.startTime + t;
      const beat = getBeatAtTime(absTime);
      const chapter = getChapterAtTime(absTime);

      const bpm =
        chapter.id === 'desempate' || chapter.id === 'intro'
          ? 96
          : beat.visualCue === 'ver-winner' || chapter.id === 'outro'
          ? 88
          : 92;
      const eighth = 60 / bpm / 2;
      const barDuration = eighth * 8;

      const barIndex = Math.floor(step / 8) % 4;
      const stepInBar = step % 8;

      const isTriumph =
        beat.visualCue === 'ver-winner' ||
        beat.visualCue === 'ver-nuance' ||
        beat.visualCue === 'ver-margin' ||
        chapter.id === 'outro';

      const isHighTension =
        chapter.id === 'intro' ||
        chapter.id === 'desempate' ||
        chapter.id === 'trinta_anos';

      const chord = (isTriumph ? TRIUMPH_PROGRESSION : MINOR_PROGRESSION)[barIndex];
      const startSample = Math.floor(t * sampleRate);

      // Bar Bass + Pad
      if (stepInBar === 0) {
        const bassFreq = NOTE_FREQ[chord.bass];
        const bassDur = Math.min(barDuration * 0.96, duration - t);
        if (bassFreq && bassDur > 0.1) {
          const bassLen = Math.min(totalFrames - startSample, Math.floor(bassDur * sampleRate));
          const att = Math.max(1, Math.floor(0.09 * sampleRate));
          const relStart = Math.floor(bassLen * 0.7);
          const inc1 = bassFreq / sampleRate;
          const inc2 = (bassFreq * 2) / sampleRate;
          const lpAlpha = (2 * Math.PI * 160) / (sampleRate + 2 * Math.PI * 160);
          let p1 = 0;
          let p2 = 0;
          let lpState = 0;

          for (let i = 0; i < bassLen; i++) {
            const env =
              i < att
                ? (i / att) * 0.42
                : i < relStart
                ? 0.42 - ((i - att) / Math.max(1, relStart - att)) * 0.06
                : 0.36 * Math.pow(1 - (i - relStart) / Math.max(1, bassLen - relStart), 2.4);
            const raw = fastSin(p1) + fastTri(p2) * 0.18;
            lpState += lpAlpha * (raw - lpState);
            const s = lpState * env;
            dryL[startSample + i] += s;
            dryR[startSample + i] += s;
            p1 += inc1;
            p2 += inc2;
          }
        }

        const padDur = Math.min(barDuration * 1.04, duration - t);
        if (padDur > 0.15) {
          const padLen = Math.min(totalFrames - startSample, Math.floor(padDur * sampleRate));
          const attEnd = Math.floor(padLen * 0.25);
          const relStart = Math.floor(padLen * 0.72);
          const peakCutoff = Math.floor(padLen * 0.45);

          for (let v = 0; v < chord.pad.length; v++) {
            const pFreq = NOTE_FREQ[chord.pad[v]];
            if (!pFreq) continue;
            const detuneMul = v % 2 === 0 ? 0.9977 : 1.0023;
            const inc = (pFreq * detuneMul) / sampleRate;
            const panL = v % 2 === 0 ? 0.85 : 0.65;
            const panR = v % 2 === 0 ? 0.65 : 0.85;
            let phase = (v * 0.23) % 1;
            let lpState = 0;

            for (let i = 0; i < padLen; i++) {
              const env =
                i < attEnd
                  ? (i / Math.max(1, attEnd)) * 0.058
                  : i < relStart
                  ? 0.058 - ((i - attEnd) / Math.max(1, relStart - attEnd)) * 0.01
                  : 0.048 * Math.pow(1 - (i - relStart) / Math.max(1, padLen - relStart), 2.3);

              const cutoff =
                i < peakCutoff
                  ? 340 + (380 * i) / Math.max(1, peakCutoff)
                  : 720 - (300 * (i - peakCutoff)) / Math.max(1, padLen - peakCutoff);
              const alpha = (2 * Math.PI * cutoff) / (sampleRate + 2 * Math.PI * cutoff);
              lpState += alpha * (fastSaw(phase) - lpState);
              const val = lpState * env;

              const idx = startSample + i;
              dryL[idx] += val * panL;
              dryR[idx] += val * panR;
              wetL[idx] += val * panL;
              wetR[idx] += val * panR;
              phase += inc;
            }
          }
        }
      }

      // Arpeggio Pulse
      const arpSteps = isHighTension ? [0, 2, 3, 4, 6, 7] : [0, 2, 4, 6];
      if (arpSteps.includes(stepInBar)) {
        const noteName = chord.arp[stepInBar % chord.arp.length];
        const f = NOTE_FREQ[noteName];
        const noteDur = Math.min(eighth * 2.4, duration - t);
        if (f && noteDur > 0.08) {
          const vel = stepInBar === 0 || stepInBar === 4 ? 0.14 : 0.085;
          const noteLen = Math.min(totalFrames - startSample, Math.floor(noteDur * sampleRate));
          const att = Math.max(1, Math.floor(0.014 * sampleRate));
          const overDecayFrames = Math.max(1, Math.floor(0.18 * sampleRate));
          const inc1 = f / sampleRate;
          const inc2 = (f * 2) / sampleRate;
          let p1 = 0;
          let p2 = 0;
          let lpState = 0;

          for (let i = 0; i < noteLen; i++) {
            const env =
              i < att
                ? (i / att) * vel
                : vel * Math.pow(1 - (i - att) / Math.max(1, noteLen - att), 3.2);
            const overEnv = i < overDecayFrames ? 0.22 * (1 - i / overDecayFrames) : 0;
            const cutoff = 1600 - 1080 * (i / noteLen);
            const alpha = (2 * Math.PI * cutoff) / (sampleRate + 2 * Math.PI * cutoff);
            const raw = fastTri(p1) + fastSin(p2) * overEnv;
            lpState += alpha * (raw - lpState);
            const val = lpState * env;
            const idx = startSample + i;
            dryL[idx] += val;
            dryR[idx] += val;
            wetL[idx] += val;
            wetR[idx] += val;
            p1 += inc1;
            p2 += inc2;
          }
        }
      }

      // Sub Kick
      const kickSteps = isHighTension ? [0, 3, 4] : [0, 4];
      if (kickSteps.includes(stepInBar) && duration - t > 0.1) {
        const kickLen = Math.min(totalFrames - startSample, Math.floor(0.25 * sampleRate));
        const pitchLen = Math.floor(0.11 * sampleRate);
        const att = Math.max(1, Math.floor(0.008 * sampleRate));
        const amp = stepInBar === 0 ? 0.42 : 0.26;
        let phase = 0;

        for (let i = 0; i < kickLen; i++) {
          const freq = i < pitchLen ? 112 * Math.pow(42 / 112, i / pitchLen) : 42;
          const env =
            i < att
              ? (i / att) * amp
              : amp * Math.pow(1 - (i - att) / Math.max(1, kickLen - att), 2.8);
          const val = fastSin(phase) * env;
          dryL[startSample + i] += val;
          dryR[startSample + i] += val;
          phase += freq / sampleRate;
        }
      }

      // Crisp Pulse Hat
      if ((stepInBar % 2 === 1 || (isHighTension && stepInBar === 6)) && duration - t > 0.05) {
        const hatLen = Math.min(totalFrames - startSample, Math.floor(0.045 * sampleRate));
        const att = Math.max(1, Math.floor(0.003 * sampleRate));
        const amp = stepInBar === 2 || stepInBar === 6 ? 0.045 : 0.025;
        let prev = 0;
        let hp = 0;

        for (let i = 0; i < hatLen; i++) {
          noiseSeed ^= noiseSeed << 13;
          noiseSeed ^= noiseSeed >>> 17;
          noiseSeed ^= noiseSeed << 5;
          const white = (noiseSeed | 0) / 2147483648;
          hp = 0.72 * (hp + white - prev);
          prev = white;
          const env =
            i < att
              ? (i / att) * amp
              : amp * Math.pow(1 - (i - att) / Math.max(1, hatLen - att), 2.4);
          const val = hp * env;
          const idx = startSample + i;
          dryL[idx] += val;
          dryR[idx] += val;
          wetL[idx] += val;
          wetR[idx] += val;
        }
      }

      t += eighth;
      step = (step + 1) % 32;
    }

    // Hall reverb pass
    opts.onProgress?.(0.7, 'A aplicar acústica de estúdio...');
    await yieldToUi();
    await applyFastHallReverb(wetL, wetR, sampleRate, opts.signal);

    // Combine dry + wet, apply vintage lowpass & vocal-pocket dip & music volume envelope
    opts.onProgress?.(0.84, 'A equilibrar música e voz...');
    await yieldToUi();

    const bwBeat = SCRIPT_BEATS.find((b) => b.visualCue === 'camp-bw');
    const bwStartSample = bwBeat ? Math.floor((bwBeat.start - opts.startTime) * sampleRate) : -1;
    const bwEndSample = bwBeat ? Math.floor((bwBeat.end - opts.startTime) * sampleRate) : -1;

    // 2350 Hz, -4.5 dB peaking EQ coefficients for vocal pocket clarity
    const f0 = 2350;
    const Q = 0.9;
    const A = Math.pow(10, -4.5 / 40);
    const w0 = (2 * Math.PI * f0) / sampleRate;
    const sinW0 = Math.sin(w0);
    const cosW0 = Math.cos(w0);
    const alpha = sinW0 / (2 * Q);
    const b0 = 1 + alpha * A;
    const b1 = -2 * cosW0;
    const b2 = 1 - alpha * A;
    const a0 = 1 + alpha / A;
    const a1 = -2 * cosW0;
    const a2 = 1 - alpha / A;
    const nb0 = b0 / a0;
    const nb1 = b1 / a0;
    const nb2 = b2 / a0;
    const na1 = a1 / a0;
    const na2 = a2 / a0;

    let lpL = 0;
    let lpR = 0;
    let x1L = 0, x2L = 0, y1L = 0, y2L = 0;
    let x1R = 0, x2R = 0, y1R = 0, y2R = 0;

    const targetGain = 0.05 + opts.musicVolume * 0.22;
    const fadeInSamples = Math.max(1, Math.floor(Math.min(0.8, duration * 0.15) * sampleRate));
    const fadeOutSamples = duration > 1.2 ? Math.floor(0.8 * sampleRate) : 0;
    const fadeOutStart = totalFrames - fadeOutSamples;

    const lpNormal = (2 * Math.PI * 3800) / (sampleRate + 2 * Math.PI * 3800);
    const lpVintage = (2 * Math.PI * 1150) / (sampleRate + 2 * Math.PI * 1150);

    const yieldStep = 2_000_000;
    for (let i = 0; i < totalFrames; i++) {
      if (i > 0 && i % yieldStep === 0) {
        checkAbort(opts.signal);
        await yieldToUi();
      }

      const rawL = dryL[i] * 0.75 + wetL[i] * 0.42;
      const rawR = dryR[i] * 0.75 + wetR[i] * 0.42;

      const isVintage =
        bwStartSample >= 0 && i >= bwStartSample && i <= bwEndSample;
      const lpCoeff = isVintage ? lpVintage : lpNormal;
      lpL += lpCoeff * (rawL - lpL);
      lpR += lpCoeff * (rawR - lpR);

      // Vocal-pocket EQ
      const eqL = nb0 * lpL + nb1 * x1L + nb2 * x2L - na1 * y1L - na2 * y2L;
      x2L = x1L;
      x1L = lpL;
      y2L = y1L;
      y1L = eqL;

      const eqR = nb0 * lpR + nb1 * x1R + nb2 * x2R - na1 * y1R - na2 * y2R;
      x2R = x1R;
      x1R = lpR;
      y2R = y1R;
      y1R = eqR;

      let env = targetGain;
      if (i < fadeInSamples) {
        env *= i / fadeInSamples;
      } else if (fadeOutSamples > 0 && i > fadeOutStart) {
        env *= Math.max(0, (totalFrames - i) / fadeOutSamples);
      }

      // Gentle soft-knee music bus limiting before mixing with voice
      const mL = Math.tanh(eqL * 1.15) * env;
      const mR = Math.tanh(eqR * 1.15) * env;

      outL[i] += mL;
      outR[i] += mR;
    }
  }

  // 4. Master soft-clip limiter pass to guarantee zero digital clipping
  opts.onProgress?.(0.94, 'A finalizar mistura áudio...');
  await yieldToUi();
  const threshold = 0.88;
  for (let i = 0; i < totalFrames; i++) {
    const l = outL[i];
    if (l > threshold) {
      outL[i] = threshold + (1 - threshold) * Math.tanh((l - threshold) / (1 - threshold));
    } else if (l < -threshold) {
      outL[i] = -threshold - (1 - threshold) * Math.tanh((-l - threshold) / (1 - threshold));
    }

    const r = outR[i];
    if (r > threshold) {
      outR[i] = threshold + (1 - threshold) * Math.tanh((r - threshold) / (1 - threshold));
    } else if (r < -threshold) {
      outR[i] = -threshold - (1 - threshold) * Math.tanh((-r - threshold) / (1 - threshold));
    }
  }

  opts.onProgress?.(1, 'Áudio misturado.');
  return {
    left: outL,
    right: outR,
    sampleRate,
    length: totalFrames,
  };
}
