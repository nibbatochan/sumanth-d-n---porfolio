// Instrument audio player for the Instruments chapter.
// Reads /composi/sounds/map.json, decodes and caches sample files, and synthesizes 600 ms Web Audio voices for synth entries.

const MAP_URL = '/composi/sounds/map.json';
const SYNTH_DURATION = 0.6;

let ctx = null;
let soundEnabled = false;
let mapPromise = null;
let mapData = null;

const rawCache = new Map();
const bufferCache = new Map();
const decodeCache = new Map();
const lastPlayedAt = new Map();
let noiseBuffer = null;

export const setInstrumentSoundEnabled = (enabled) => {
  soundEnabled = Boolean(enabled);
};

const getCtx = () => {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!ctx) ctx = new AudioCtx();
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
};

const loadMap = () => {
  if (mapData) return Promise.resolve(mapData);
  if (mapPromise) return mapPromise;
  mapPromise = (async () => {
    try {
      const res = await fetch(MAP_URL);
      if (!res.ok) return null;
      const json = await res.json();
      mapData = json;
      return json;
    } catch {
      return null;
    }
  })();
  return mapPromise;
};

const lookupEntry = (map, name) => {
  if (!map || !name) return null;
  if (map[name]) return map[name];
  const lower = String(name).trim().toLowerCase();
  const key = Object.keys(map).find((k) => k.toLowerCase() === lower);
  return key ? map[key] : null;
};

const fetchRaw = (filePath) => {
  if (rawCache.has(filePath)) return rawCache.get(filePath);
  const promise = (async () => {
    try {
      const res = await fetch(filePath);
      if (!res.ok) return null;
      return await res.arrayBuffer();
    } catch {
      return null;
    }
  })();
  rawCache.set(filePath, promise);
  return promise;
};

const loadBuffer = (filePath, ac) => {
  if (bufferCache.has(filePath)) return Promise.resolve(bufferCache.get(filePath));
  if (decodeCache.has(filePath)) return decodeCache.get(filePath);
  const promise = (async () => {
    try {
      const raw = await fetchRaw(filePath);
      if (!raw) return null;
      const decoded = await ac.decodeAudioData(raw.slice(0));
      bufferCache.set(filePath, decoded);
      return decoded;
    } catch {
      return null;
    }
  })();
  decodeCache.set(filePath, promise);
  return promise;
};

const playBuffer = (ac, buffer, { playbackRate = 1, when = 0, gain = 0.55 } = {}) => {
  try {
    const src = ac.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = playbackRate;

    const startAt = ac.currentTime + Math.max(0, when);
    const naturalDur = buffer.duration / Math.max(0.25, playbackRate);
    const dur = Math.max(0.12, Math.min(1.6, naturalDur));
    const release = Math.min(0.18, dur * 0.35);

    const g = ac.createGain();
    const peak = Math.max(0.001, Math.min(0.9, gain));
    g.gain.setValueAtTime(0.0001, startAt);
    g.gain.linearRampToValueAtTime(peak, startAt + 0.006);
    g.gain.setValueAtTime(peak, startAt + Math.max(0.02, dur - release));
    g.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);

    src.connect(g);
    g.connect(ac.destination);
    src.start(startAt);
    src.stop(startAt + dur + 0.04);
  } catch {
    /* silent fallback */
  }
};

const getNoiseBuffer = (ac) => {
  if (noiseBuffer && noiseBuffer.sampleRate === ac.sampleRate) return noiseBuffer;
  const length = Math.floor(ac.sampleRate * SYNTH_DURATION);
  const buf = ac.createBuffer(1, length, ac.sampleRate);
  const ch = buf.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    // Subtle tape/vinyl floor plus sparse sharp crackle pops
    const pop = Math.random() < 0.0022 ? (Math.random() * 2 - 1) * 0.95 : 0;
    const hiss = (Math.random() * 2 - 1) * 0.09;
    ch[i] = Math.max(-1, Math.min(1, hiss + pop));
  }
  noiseBuffer = buf;
  return buf;
};

const playSynth = (ac, synthName, { semitone = 0, when = 0, gain = 0.38 } = {}) => {
  try {
    const startAt = ac.currentTime + Math.max(0, when);
    const dur = SYNTH_DURATION;
    const stopAt = startAt + dur + 0.04;
    const ratio = Math.pow(2, semitone / 12);
    const master = ac.createGain();
    master.connect(ac.destination);

    const kind = String(synthName || '').toLowerCase();

    if (kind === 'crackle' || kind === 'vinyl crackle') {
      const src = ac.createBufferSource();
      src.buffer = getNoiseBuffer(ac);
      const hp = ac.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(900, startAt);
      const bp = ac.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2600, startAt);
      bp.Q.setValueAtTime(1.1, startAt);

      master.gain.setValueAtTime(0.0001, startAt);
      master.gain.linearRampToValueAtTime(gain * 0.9, startAt + 0.02);
      master.gain.setValueAtTime(gain * 0.85, startAt + dur - 0.08);
      master.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);

      src.connect(hp);
      hp.connect(bp);
      bp.connect(master);
      src.start(startAt);
      src.stop(stopAt);
      return;
    }

    if (kind === 'reese') {
      const filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(480, startAt);
      filter.frequency.exponentialRampToValueAtTime(240, startAt + dur);
      filter.Q.setValueAtTime(2.5, startAt);

      master.gain.setValueAtTime(0.0001, startAt);
      master.gain.linearRampToValueAtTime(gain * 0.8, startAt + 0.03);
      master.gain.setValueAtTime(gain * 0.72, startAt + dur - 0.14);
      master.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);

      [-14, 14].forEach((cents) => {
        const osc = ac.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(55 * ratio, startAt);
        osc.detune.setValueAtTime(cents, startAt);
        osc.connect(filter);
        osc.start(startAt);
        osc.stop(stopAt);
      });
      filter.connect(master);
      return;
    }

    if (kind === 'wobble') {
      const filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(520, startAt);
      filter.Q.setValueAtTime(4.2, startAt);

      const lfo = ac.createOscillator();
      const lfoGain = ac.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(5.5, startAt);
      lfoGain.gain.setValueAtTime(380, startAt);
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      const saw = ac.createOscillator();
      saw.type = 'sawtooth';
      saw.frequency.setValueAtTime(55 * ratio, startAt);

      const sub = ac.createOscillator();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(55 * ratio, startAt);

      master.gain.setValueAtTime(0.0001, startAt);
      master.gain.linearRampToValueAtTime(gain * 0.85, startAt + 0.02);
      master.gain.setValueAtTime(gain * 0.75, startAt + dur - 0.12);
      master.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);

      saw.connect(filter);
      sub.connect(filter);
      filter.connect(master);
      lfo.start(startAt);
      saw.start(startAt);
      sub.start(startAt);
      lfo.stop(stopAt);
      saw.stop(stopAt);
      sub.stop(stopAt);
      return;
    }

    if (kind === 'brass' || kind === 'tuba') {
      const filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(160, startAt);
      filter.frequency.exponentialRampToValueAtTime(620, startAt + 0.14);
      filter.frequency.exponentialRampToValueAtTime(280, startAt + dur);
      filter.Q.setValueAtTime(1.8, startAt);

      const osc1 = ac.createOscillator();
      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(65.41 * ratio, startAt);

      const osc2 = ac.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(65.41 * ratio, startAt);

      master.gain.setValueAtTime(0.0001, startAt);
      master.gain.linearRampToValueAtTime(gain * 0.88, startAt + 0.08);
      master.gain.setValueAtTime(gain * 0.74, startAt + dur - 0.16);
      master.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(master);
      osc1.start(startAt);
      osc2.start(startAt);
      osc1.stop(stopAt);
      osc2.stop(stopAt);
      return;
    }

    if (kind === 'supersaw') {
      const filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(3600, startAt);
      filter.frequency.exponentialRampToValueAtTime(1500, startAt + dur);

      master.gain.setValueAtTime(0.0001, startAt);
      master.gain.linearRampToValueAtTime(gain * 0.55, startAt + 0.02);
      master.gain.setValueAtTime(gain * 0.45, startAt + dur - 0.18);
      master.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);

      [-22, -10, 0, 10, 22].forEach((cents) => {
        const osc = ac.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(261.63 * ratio, startAt);
        osc.detune.setValueAtTime(cents, startAt);
        osc.connect(filter);
        osc.start(startAt);
        osc.stop(stopAt);
      });
      filter.connect(master);
      return;
    }

    if (kind === 'pluck') {
      const filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(3400, startAt);
      filter.frequency.exponentialRampToValueAtTime(260, startAt + 0.28);
      filter.Q.setValueAtTime(1.5, startAt);

      const osc1 = ac.createOscillator();
      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(329.63 * ratio, startAt);

      const osc2 = ac.createOscillator();
      osc2.type = 'sawtooth';
      osc2.frequency.setValueAtTime(329.63 * ratio, startAt);

      master.gain.setValueAtTime(0.0001, startAt);
      master.gain.linearRampToValueAtTime(gain * 0.8, startAt + 0.005);
      master.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(master);
      osc1.start(startAt);
      osc2.start(startAt);
      osc1.stop(stopAt);
      osc2.stop(stopAt);
      return;
    }

    // Default / stab: minor chord stab
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2900, startAt);
    filter.frequency.exponentialRampToValueAtTime(480, startAt + 0.22);
    filter.Q.setValueAtTime(1.4, startAt);

    master.gain.setValueAtTime(0.0001, startAt);
    master.gain.linearRampToValueAtTime(gain * 0.65, startAt + 0.008);
    master.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);

    [0, 3, 7].forEach((chordSemi) => {
      const osc = ac.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(261.63 * Math.pow(2, (semitone + chordSemi) / 12), startAt);
      osc.connect(filter);
      osc.start(startAt);
      osc.stop(stopAt);
    });
    filter.connect(master);
  } catch {
    /* silent fallback */
  }
};

export const preloadInstrumentMap = () => {
  try {
    if (typeof window === 'undefined') return;
    loadMap().catch(() => {});
  } catch {
    /* silent */
  }
};

export const preloadInstruments = (names = []) => {
  try {
    if (typeof window === 'undefined' || !names.length) return;
    loadMap()
      .then((map) => {
        if (!map) return;
        names.forEach((name) => {
          const entry = lookupEntry(map, name);
          if (entry?.file) fetchRaw(entry.file);
        });
      })
      .catch(() => {});
  } catch {
    /* silent */
  }
};

export const playInstrument = (name, { semitone = 0, when = 0, gain = 0.55, sound } = {}) => {
  try {
    const allowed = sound !== undefined ? Boolean(sound) : soundEnabled;
    if (!allowed || !name) return;

    const nowTs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const dedupeKey = `${String(name).toLowerCase()}:${semitone}`;
    const prevTs = lastPlayedAt.get(dedupeKey) || 0;
    if (nowTs - prevTs < 50) return;
    lastPlayedAt.set(dedupeKey, nowTs);

    const ac = getCtx();
    if (!ac) return;

    const requestedAt = nowTs;

    const trigger = (map) => {
      try {
        const entry = lookupEntry(map, name);
        if (!entry) return;

        if (entry.synth) {
          const elapsed = ((typeof performance !== 'undefined' ? performance.now() : Date.now()) - requestedAt) / 1000;
          playSynth(ac, entry.synth, {
            semitone,
            when: Math.max(0, when - elapsed),
            gain: Math.min(0.42, gain * 0.7),
          });
          return;
        }

        if (entry.file) {
          const playbackRate = entry.root === null ? 1 : Math.pow(2, semitone / 12);
          if (bufferCache.has(entry.file)) {
            playBuffer(ac, bufferCache.get(entry.file), { playbackRate, when, gain });
            return;
          }
          loadBuffer(entry.file, ac)
            .then((buffer) => {
              if (!buffer) return;
              const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
              const elapsed = (nowMs - requestedAt) / 1000;
              playBuffer(ac, buffer, {
                playbackRate,
                when: Math.max(0, when - elapsed),
                gain,
              });
            })
            .catch(() => {});
        }
      } catch {
        /* silent */
      }
    };

    const dispatch = (map) => {
      try {
        if (ac.state === 'running') {
          trigger(map);
          return;
        }
        ac.resume()
          .then(() => {
            if (ac.state === 'running') trigger(map);
          })
          .catch(() => {});
      } catch {
        /* silent */
      }
    };

    if (mapData) {
      dispatch(mapData);
      return;
    }

    loadMap()
      .then((map) => {
        if (map) dispatch(map);
      })
      .catch(() => {});
  } catch {
    /* no audio: stay silent */
  }
};
