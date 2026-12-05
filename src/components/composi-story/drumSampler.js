// Drum sample player for Calm. Loads kick, snare, and hi-hat MP3s on the shared audio bus, 3 dB below piano.
import { getAudioBus } from './pianoSampler';

const DRUM_FILES = {
  kick: '/composi/sounds/kick.mp3',
  snare: '/composi/sounds/snare.mp3',
  'hi-hat': '/composi/sounds/hi-hat.mp3',
};

const DRUM_TRIM_DB = -3;
const DRUM_BUS_GAIN = Math.pow(10, DRUM_TRIM_DB / 20);

let drumBus = null;
let drumBusCtx = null;
let stopEpoch = 0;
const rawCache = new Map();
const bufferCache = new Map();
const decodeCache = new Map();
const activeSources = new Set();

const getBus = () => {
  const bus = getAudioBus();
  if (!bus) return null;
  if (!drumBus || drumBusCtx !== bus.ac) {
    drumBusCtx = bus.ac;
    drumBus = bus.ac.createGain();
    drumBus.gain.value = DRUM_BUS_GAIN;
    drumBus.connect(bus.masterGain);
  }
  return { ac: bus.ac, bus: drumBus };
};

const fetchRaw = (name) => {
  const url = DRUM_FILES[name];
  if (!url) return Promise.resolve(null);
  if (rawCache.has(name)) return rawCache.get(name);
  const promise = (async () => {
    try {
      const res = await fetch(url);
      if (!res.ok) return null;
      return await res.arrayBuffer();
    } catch {
      return null;
    }
  })();
  rawCache.set(name, promise);
  return promise;
};

const loadBuffer = (name, ac) => {
  if (bufferCache.has(name)) return Promise.resolve(bufferCache.get(name));
  if (decodeCache.has(name)) return decodeCache.get(name);
  const promise = (async () => {
    try {
      const raw = await fetchRaw(name);
      if (!raw) return null;
      const decoded = await ac.decodeAudioData(raw.slice(0));
      bufferCache.set(name, decoded);
      return decoded;
    } catch {
      return null;
    }
  })();
  decodeCache.set(name, promise);
  return promise;
};

const scheduleHit = (ac, targetBus, buffer, startAt, gain) => {
  try {
    const src = ac.createBufferSource();
    src.buffer = buffer;

    const g = ac.createGain();
    const peak = Math.max(0.001, Math.min(1, gain));
    g.gain.setValueAtTime(peak, startAt);

    src.connect(g);
    g.connect(targetBus);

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
  } catch {
    /* no audio: stay silent */
  }
};

export const preloadDrums = (names = ['kick', 'snare', 'hi-hat']) => {
  try {
    if (typeof window === 'undefined') return;
    names.forEach((name) => {
      fetchRaw(name);
    });
  } catch {
    /* no audio: stay silent */
  }
};

export const stopAllDrums = () => {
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

export const playDrum = (name, { when = 0, gain = 0.45 } = {}) => {
  try {
    if (!DRUM_FILES[name]) return;
    const bus = getBus();
    if (!bus) return;
    const { ac, bus: targetBus } = bus;
    const offset = Math.max(0, when);

    if (bufferCache.has(name)) {
      scheduleHit(ac, targetBus, bufferCache.get(name), ac.currentTime + offset, gain);
      return;
    }

    const epoch = stopEpoch;
    const requestedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
    loadBuffer(name, ac)
      .then((buffer) => {
        if (!buffer || epoch !== stopEpoch) return;
        const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
        const elapsed = (nowMs - requestedAt) / 1000;
        const startAt = ac.currentTime + Math.max(0, offset - elapsed);
        scheduleHit(ac, targetBus, buffer, startAt, gain);
      })
      .catch(() => {});
  } catch {
    /* no audio: stay silent */
  }
};
