// Piano sample player for Calm. Loads public/composi/sounds/piano/*.mp3 via fetch + decodeAudioData on one shared AudioContext.
const NOTE_OFFSETS = {
  C: 0,
  'C#': 1,
  Db: 1,
  D: 2,
  'D#': 3,
  Eb: 3,
  E: 4,
  F: 5,
  'F#': 6,
  Gb: 6,
  G: 7,
  'G#': 8,
  Ab: 8,
  A: 9,
  'A#': 10,
  Bb: 10,
  B: 11,
};

const SAMPLES = [
  ['A1', 33],
  ['C2', 36], ['E2', 40], ['G2', 43], ['A2', 45],
  ['C3', 48], ['D3', 50], ['E3', 52], ['F3', 53], ['G3', 55], ['A3', 57],
  ['C4', 60], ['D4', 62], ['E4', 64], ['F4', 65], ['G4', 67], ['A4', 69],
  ['C5', 72], ['D5', 74], ['E5', 76], ['F5', 77], ['G5', 79], ['A5', 81],
];

const MASTER_GAIN = 0.5;

let ctx = null;
let masterGain = null;
let stopEpoch = 0;
const rawCache = new Map();
const bufferCache = new Map();
const decodeCache = new Map();
const activeSources = new Set();

const getCtx = () => {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!ctx) ctx = new AudioCtx();
  if (!masterGain) {
    masterGain = ctx.createGain();
    masterGain.gain.value = MASTER_GAIN;
    masterGain.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
};

export const getAudioBus = () => {
  try {
    const ac = getCtx();
    if (!ac || !masterGain) return null;
    return { ac, masterGain };
  } catch {
    return null;
  }
};

const resolveNote = (noteName) => {
  const match = String(noteName || '').trim().match(/^([A-Ga-g])([#b]?)(-?\d+)?$/);
  if (!match) return { sample: 'C4', playbackRate: 1 };
  const letter = match[1].toUpperCase();
  const accidental = match[2] || '';
  const octave = match[3] !== undefined ? Number(match[3]) : 4;
  const semi = NOTE_OFFSETS[`${letter}${accidental}`];
  if (semi === undefined) return { sample: 'C4', playbackRate: 1 };

  const midi = (octave + 1) * 12 + semi;
  let chosen = SAMPLES[0];
  for (const entry of SAMPLES) {
    if (entry[1] <= midi) chosen = entry;
    else break;
  }
  const semitones = midi - chosen[1];
  return {
    sample: chosen[0],
    playbackRate: Math.pow(2, semitones / 12),
  };
};

const fetchRaw = (sample) => {
  if (rawCache.has(sample)) return rawCache.get(sample);
  const promise = (async () => {
    try {
      const res = await fetch(`/composi/sounds/piano/${sample}.mp3`);
      if (!res.ok) return null;
      return await res.arrayBuffer();
    } catch {
      return null;
    }
  })();
  rawCache.set(sample, promise);
  return promise;
};

const loadBuffer = (sample, ac) => {
  if (bufferCache.has(sample)) return Promise.resolve(bufferCache.get(sample));
  if (decodeCache.has(sample)) return decodeCache.get(sample);
  const promise = (async () => {
    try {
      const raw = await fetchRaw(sample);
      if (!raw) return null;
      const decoded = await ac.decodeAudioData(raw.slice(0));
      bufferCache.set(sample, decoded);
      return decoded;
    } catch {
      return null;
    }
  })();
  decodeCache.set(sample, promise);
  return promise;
};

const scheduleNote = (ac, buffer, playbackRate, startAt, duration, gain) => {
  try {
    if (!masterGain) return;
    const src = ac.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = playbackRate;

    const g = ac.createGain();
    const peak = Math.max(0.001, Math.min(1, gain));
    const dur = Math.max(0.05, duration);
    const release = Math.min(0.18, dur * 0.35);

    g.gain.setValueAtTime(peak, startAt);
    g.gain.setValueAtTime(peak, startAt + Math.max(0.01, dur - release));
    g.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);

    src.connect(g);
    g.connect(masterGain);

    const entry = { src, g };
    activeSources.add(entry);
    src.onended = () => {
      activeSources.delete(entry);
      try {
        src.disconnect();
        g.disconnect();
      } catch {
        /* ignore */
      }
    };

    src.start(startAt);
    src.stop(startAt + dur + 0.03);
  } catch {
    /* no audio: stay silent */
  }
};

export const stopAllPiano = () => {
  try {
    stopEpoch += 1;
    activeSources.forEach((entry) => {
      try {
        entry.src.onended = null;
        entry.src.stop();
      } catch {
        /* already stopped */
      }
      try {
        entry.src.disconnect();
        entry.g.disconnect();
      } catch {
        /* ignore */
      }
    });
    activeSources.clear();
  } catch {
    /* no audio: stay silent */
  }
};

export const preloadPiano = (notes = ['C4', 'D#4', 'F4', 'G4', 'A#4']) => {
  try {
    if (typeof window === 'undefined') return;
    notes.forEach((n) => {
      const { sample } = resolveNote(n);
      fetchRaw(sample);
    });
  } catch {
    /* no audio: stay silent */
  }
};

export const playPiano = (noteName, { when = 0, duration = 0.9, gain = 0.5 } = {}) => {
  try {
    const ac = getCtx();
    if (!ac) return;
    const { sample, playbackRate } = resolveNote(noteName);
    const offset = Math.max(0, when);

    if (bufferCache.has(sample)) {
      scheduleNote(ac, bufferCache.get(sample), playbackRate, ac.currentTime + offset, duration, gain);
      return;
    }

    const epoch = stopEpoch;
    const requestedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
    loadBuffer(sample, ac)
      .then((buffer) => {
        if (!buffer || epoch !== stopEpoch) return;
        const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
        const elapsed = (nowMs - requestedAt) / 1000;
        const startAt = ac.currentTime + Math.max(0, offset - elapsed);
        scheduleNote(ac, buffer, playbackRate, startAt, duration, gain);
      })
      .catch(() => {});
  } catch {
    /* no audio: stay silent */
  }
};
