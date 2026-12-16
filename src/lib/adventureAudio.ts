// Browser-native Web Audio API synthesizer creating an original
// Prince of Persia / Arabian Nights-inspired adventure soundtrack
// in the D Hijaz Kar (Double Harmonic Major) scale.

type StepItem = {
  note: number | null; // Hz for plucked oud lead
  bass?: number; // Hz for low drone / oud bass
  drum?: 'dum' | 'tak' | 'roll';
  accent?: boolean;
};

// D Hijaz Kar frequencies (D4, Eb4, F#4, G4, A4, Bb4, C#5, D5)
const D2 = 73.42;
const A2 = 110.0;
const D3 = 146.83;
const Eb3 = 155.56;
const Fs3 = 185.0;
const G3 = 196.0;
const A3 = 220.0;
const Bb3 = 233.08;
const D4 = 293.66;
const Eb4 = 311.13;
const Fs4 = 369.99;
const G4 = 392.0;
const A4 = 440.0;
const Bb4 = 466.16;
const Cs5 = 554.37;
const D5 = 587.33;

// 32-step evocative desert-palace adventure loop (~245ms per 8th note)
const MELODY_SEQUENCE: StepItem[] = [
  // Phrase 1: Mysterious Palace Entrance (D -> Eb -> F# -> G -> A)
  { note: D4, bass: D2, drum: 'dum', accent: true },
  { note: null, drum: 'tak' },
  { note: Eb4, drum: 'tak' },
  { note: Fs4, drum: 'dum' },
  { note: G4, bass: D2, drum: 'tak', accent: true },
  { note: Fs4 },
  { note: Eb4, drum: 'dum' },
  { note: D4, drum: 'tak' },

  // Phrase 2: Ascending Oud Mystery (A -> Bb -> C# -> D5 -> C# -> Bb -> A)
  { note: A4, bass: A2, drum: 'dum', accent: true },
  { note: Bb4, drum: 'tak' },
  { note: Cs5, drum: 'tak' },
  { note: D5, drum: 'dum', accent: true },
  { note: Cs5, bass: A2, drum: 'tak' },
  { note: Bb4 },
  { note: A4, drum: 'dum' },
  { note: G4, drum: 'roll' },

  // Phrase 3: Heroic Resolve across Dunes (F# -> G -> A -> G -> F# -> Eb)
  { note: Fs4, bass: D3, drum: 'dum', accent: true },
  { note: G4, drum: 'tak' },
  { note: A4, drum: 'tak' },
  { note: Bb4, drum: 'dum' },
  { note: A4, bass: G3, drum: 'tak', accent: true },
  { note: G4 },
  { note: Fs4, drum: 'dum' },
  { note: Eb4, drum: 'tak' },

  // Phrase 4: Cadence Back to Basecamp Torchlight (Eb -> F# -> Eb -> D)
  { note: Fs4, bass: Eb3, drum: 'dum', accent: true },
  { note: Eb4, drum: 'tak' },
  { note: D4, drum: 'tak' },
  { note: Cs5, drum: 'dum' },
  { note: A4, bass: A2, drum: 'tak' },
  { note: Fs4, bass: Fs3 },
  { note: Eb4, bass: Bb3, drum: 'dum' },
  { note: D4, bass: A3, drum: 'roll' },
];

let audioCtx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;
let loopTimer: number | null = null;
let droneOsc1: OscillatorNode | null = null;
let droneOsc2: OscillatorNode | null = null;
let droneGain: GainNode | null = null;
let currentStep = 0;
let playing = false;

function ensureContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;

  if (!audioCtx) {
    audioCtx = new Ctx();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.16;
    masterGain.connect(audioCtx.destination);

    // Precompute short noise burst buffer for darbuka/frame-drum percussive transients
    const sampleRate = audioCtx.sampleRate;
    const length = Math.floor(sampleRate * 0.12);
    noiseBuffer = audioCtx.createBuffer(1, length, sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
  }

  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playOudPluck(ctx: AudioContext, freq: number, time: number, duration = 0.55, vol = 0.34) {
  if (!masterGain) return;

  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc1.type = 'triangle';
  osc1.frequency.setValueAtTime(freq, time);
  // Subtle microtonal slide-in characteristic of an oud string
  osc1.frequency.exponentialRampToValueAtTime(freq * 1.003, time + 0.04);
  osc1.frequency.exponentialRampToValueAtTime(freq, time + 0.18);

  osc2.type = 'sawtooth';
  osc2.frequency.setValueAtTime(freq * 2, time);

  const osc2Mix = ctx.createGain();
  osc2Mix.gain.value = 0.18;

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(2200, time);
  filter.frequency.exponentialRampToValueAtTime(480, time + duration * 0.85);
  filter.Q.value = 2.4;

  gain.gain.setValueAtTime(0.001, time);
  gain.gain.linearRampToValueAtTime(vol, time + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

  osc1.connect(filter);
  osc2.connect(osc2Mix);
  osc2Mix.connect(filter);
  filter.connect(gain);
  gain.connect(masterGain);

  osc1.start(time);
  osc2.start(time);
  osc1.stop(time + duration + 0.03);
  osc2.stop(time + duration + 0.03);
}

function playBassPluck(ctx: AudioContext, freq: number, time: number) {
  if (!masterGain) return;
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, time);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(340, time);

  gain.gain.setValueAtTime(0.001, time);
  gain.gain.linearRampToValueAtTime(0.24, time + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.65);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(masterGain);

  osc.start(time);
  osc.stop(time + 0.68);
}

function playDarbuka(ctx: AudioContext, type: 'dum' | 'tak' | 'roll', time: number) {
  if (!masterGain) return;

  if (type === 'dum') {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, time);
    osc.frequency.exponentialRampToValueAtTime(56, time + 0.14);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.32, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.19);

    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(time);
    osc.stop(time + 0.21);
  } else if (noiseBuffer) {
    const hits = type === 'roll' ? [0, 0.075] : [0];
    hits.forEach((offset, idx) => {
      const t = time + offset;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;

      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(idx === 0 ? 1900 : 2400, t);
      hp.Q.value = 1.6;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.14 : 0.1, t + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);

      src.connect(hp);
      hp.connect(gain);
      gain.connect(masterGain!);
      src.start(t);
      src.stop(t + 0.08);
    });
  }
}

function startDrone(ctx: AudioContext) {
  if (!masterGain || droneOsc1) return;
  droneGain = ctx.createGain();
  droneGain.gain.setValueAtTime(0.001, ctx.currentTime);
  droneGain.gain.linearRampToValueAtTime(0.085, ctx.currentTime + 1.2);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 320;

  droneOsc1 = ctx.createOscillator();
  droneOsc1.type = 'triangle';
  droneOsc1.frequency.value = D2;

  droneOsc2 = ctx.createOscillator();
  droneOsc2.type = 'sine';
  droneOsc2.frequency.value = A2;

  droneOsc1.connect(filter);
  droneOsc2.connect(filter);
  filter.connect(droneGain);
  droneGain.connect(masterGain);

  droneOsc1.start();
  droneOsc2.start();
}

function stopDrone(ctx: AudioContext | null) {
  if (!ctx || !droneGain) return;
  try {
    const now = ctx.currentTime;
    droneGain.gain.cancelScheduledValues(now);
    droneGain.gain.setValueAtTime(droneGain.gain.value, now);
    droneGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    const o1 = droneOsc1;
    const o2 = droneOsc2;
    setTimeout(() => {
      try {
        o1?.stop();
        o2?.stop();
      } catch {
        // Ignore already stopped oscillators
      }
    }, 380);
  } catch {
    // Ignore cleanup errors
  }
  droneOsc1 = null;
  droneOsc2 = null;
  droneGain = null;
}

export function playBasecampPortalSound(): void {
  const ctx = ensureContext();
  if (!ctx) return;

  const now = ctx.currentTime + 0.02;
  const flourish = [D4, Eb4, Fs4, A4, Bb4, Cs5, D5];
  flourish.forEach((freq, i) => {
    playOudPluck(ctx, freq, now + i * 0.085, 0.75, 0.3);
  });
  playDarbuka(ctx, 'dum', now);
  playDarbuka(ctx, 'dum', now + 0.52);
}

export function startAdventureBgm(): void {
  if (playing) return;
  const ctx = ensureContext();
  if (!ctx) return;

  playing = true;
  currentStep = 0;
  if (masterGain) {
    masterGain.gain.setTargetAtTime(0.16, ctx.currentTime, 0.25);
  }
  startDrone(ctx);

  const stepMs = 245;
  const tick = () => {
    if (!playing || !audioCtx) return;
    const item = MELODY_SEQUENCE[currentStep % MELODY_SEQUENCE.length];
    const when = audioCtx.currentTime + 0.02;

    if (item.note) {
      playOudPluck(audioCtx, item.note, when, item.accent ? 0.68 : 0.45, item.accent ? 0.36 : 0.27);
    }
    if (item.bass) {
      playBassPluck(audioCtx, item.bass, when);
    }
    if (item.drum) {
      playDarbuka(audioCtx, item.drum, when);
    }

    currentStep = (currentStep + 1) % MELODY_SEQUENCE.length;
  };

  tick();
  loopTimer = window.setInterval(tick, stepMs);
}

export function stopAdventureBgm(): void {
  playing = false;
  if (loopTimer !== null) {
    window.clearInterval(loopTimer);
    loopTimer = null;
  }
  stopDrone(audioCtx);
}

export function isAdventureBgmPlaying(): boolean {
  return playing;
}
