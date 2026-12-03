import React, { useEffect, useRef, useState, useCallback } from 'react';

/**
 * LeviTitanOverlay: Levi vs the Attack Titan, as the scroll-up. A separate direction; LeviAscendOverlay is untouched.
 *
 *   1  click: a one-second camera shake
 *   2  Levi side-jumps up the page (3-4 hooks)
 *   3  the Titan walks in from a random edge, screams (sound waves, the page shudders)
 *   4  the combination: punch, kicks, jump and fall (landing quake), jump kick. Two rounds in random order, each round
 *      alternating between a near strike and a far one. Levi dodges every one by hooking to the other side.
 *   5  finish: the Titan screams once more, Levi jumps in and slashes the neck, the Titan reels, rolls and hits the ground
 *      (quake); Levi swings back 2-3 times, then one long rope carries him out through the top
 *
 * The Titan lives in page coordinates and the camera holds still while the fight lasts, so the fist, the hooks and Levi
 * share one pixel space. Anchors in the fight are free points on screen, not page elements.
 */

const CELL = 280;
const ROW = { CROUCH: 0, AIM: 1, DASH: 2, SURGE: 4 };
// Measured on the main sheet: the body is about 138 px tall in every row except crouch (median ~150), dash (~146) and
// surge (~189, arm up). Scale each row so the figure is the same height on screen.
const ROW_SIZE = { 0: 0.92, 1: 1, 2: 0.94, 4: 0.73 };
// Grip of the raised hand per pose (row 1 aiming, row 4 holding the rope overhead), in sprite-cell px from the centre.
const SOCKETS = { 1: { x: 46.5, y: -49.5 }, 4: { x: 23.5, y: -92.5 } };
// Direction the raised arm points, measured from straight up (rad).
const ARM_RAD = 0.96;

const GRAVITY = 2000; // px/s^2
// Testing: no time limit. Every stage gets FREE_STAGE_MS, so nothing is squeezed to fit a budget.
// Set FREE_TIME = false to go back to a fixed total of TOTAL_MS.
const FREE_TIME = true;
const FREE_STAGE_MS = 1700;
const TOTAL_MS = 5600;
const CROUCH_MS = 1000; // the quake: he crouches while the ground shakes
const SURGE_MS = 1700; // final rise + hold + fade
const DASH_MS = 500; // hang time at the top of the arc between hooks
const HOOK_SPEED = 2860; // px/s, slow enough to watch the throw
// Drop a licensed copy of the track at public/audio/aot-opening.mp3 and it plays during the climb.
// The file is not bundled: the song is copyrighted. A missing file is simply skipped.
const MUSIC_SRC = '/audio/aot-opening.mp3';
const CAM_FOLLOW = 0.88; // Levi sits low on screen so the anchors above him stay visible

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (x) => {
  const t = clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
};
const lerp = (a, b, t) => a + (b - a) * t;

// Slice sheet: 5 columns x 3 rows of 630x512 cells (row 0 approach, row 1 spin, row 2 finish). Titan sheet: 8 columns x 4 rows of 424x384 cells, frame = row * 8 + col.
const SLICE_CW = 630;
const SLICE_CH = 512;
const SLICE_COLS = 5;
const SLICE_SCALE = 0.709; // cell height relative to renderSize: puts the figure at the same height as the main Levi
// frames 2 and 4 of the approach row repeat frames 1 and 3, so they are skipped
const SLICE_SEQ_A = [0, 1, 3]; // approach
const SLICE_SEQ_B = [5, 6, 7, 8, 9, 10, 11, 12]; // the slash: spin, then the finish, in slow motion
const SLICE_SEQ_C = [13, 14]; // exit
const SL_A = 0.3;
const SL_B = 1.6; // the slash itself, slowed so it reads
const SL_C = 0.4;
const TITAN_CW = 424;
const TITAN_CH = 384;
const TITAN_COLS = 8;
const TITAN_ASPECT = TITAN_CW / TITAN_CH;
// sheet 2 (ids 0-31): walk, roar, wind-up and punch, neck hit. sheet 3 (ids 100-131): jump, kicks, scream, fall.
const TF = {
  WALK: [0, 1, 2, 3, 4, 5, 6, 7],
  ROAR: [8, 9, 10, 11, 12, 13, 14],
  HIT: [124, 128, 127], // neck steam, then the green fade (sheet 3)
  STAGGER: [25, 27], // then the fall as it was: stagger, drop to the knees, collapse (sheet 2)
  KNEEL: [28, 29, 30],
  DOWN: 31
};
// a jump as keys: x eases across, y follows a parabola (up and back down), the pose changes with progress
const arc = (t0, t1, d0, d1, h, poses, n = 16) => {
  const out = [];
  for (let i = 0; i <= n; i += 1) {
    const u = i / n;
    const e = u * u * (3 - 2 * u);
    let f = poses[0][1];
    for (const pz of poses) if (u >= pz[0]) f = pz[1];
    out.push([t0 + (t1 - t0) * u, f, d0 + (d1 - d0) * e, -h * 4 * u * (1 - u)]);
  }
  return out;
};
// Attack scripts. Keys are [time, frame, dx, dy]: dx in cell widths toward the player, dy in cell heights (up is negative).
// hits: moments the strike lands. sonic: moments a scream ring leaves the mouth. far: the strike reaches the far side of
// the screen (dx is scaled by a lunge so the landing point meets where Levi hangs). reach: dx at the hit, for that scale.
// new strips, cut with each figure kept at its own source height (see the sheet notes in public/)
const DASH_CW = 339;
const DASH_CH = 348;
const SMASH_CW = 283;
const SMASH_CH = 261;
const ESC_CW = 200;
const ESC_CH = 179;
const TOR_CW = 189;
const TOR_CH = 211;
// every sprite is drawn so its figure stands the same height as Levi's main sprite (0.49 of renderSize)
const LEVI_FIG = 0.493;
const ATTACKS = {
  // dash punch (sheet ids 300-307): wind-up, load, then he shoots forward with the air tearing around the fist, dust at his feet
  dashpunch: {
    dur: 1.4,
    far: true,
    reach: 0.36,
    keys: [[0, 300, 0, 0], [0.08, 301, 0, 0], [0.16, 302, 0, 0], [0.24, 303, 0.01, 0], [0.32, 304, 0.05, 0], [0.4, 305, 0.14, 0], [0.48, 306, 0.26, 0], [0.62, 307, 0.36, 0], [1.2, 307, 0.36, 0], [1.4, 8, 0.36, 0]],
    hits: [0.62]
  },
  // jump smash (sheet ids 200-209): crouch, leap, arms up, overhead, dive, slam into the ground, dust
  smash: {
    dur: 3.2,
    far: true,
    reach: 0.3,
    land: true,
    hard: true,
    // 200 crouch, 201 push off, then the arc (u is 0..1 across it): 202 leap, 203 rise, 204 arms overhead at the top,
    // 205 the fall begins, 206 low, 207 stretched for the dive. Then the two smash frames: 208 the lunge, 209 the fist in the ground.
    keys: [[0, 200, 0, 0], [0.2, 201, 0, 0], ...arc(0.48, 1.6, 0.02, 0.3, 0.9, [[0, 202], [0.12, 203], [0.45, 204], [0.62, 205], [0.75, 206], [0.88, 207]]), [1.66, 208, 0.3, 0], [2.0, 209, 0.3, 0], [3.0, 209, 0.3, 0], [3.2, 8, 0.3, 0]],
    hits: [2.0]
  },
  // wind-up (16-18), then the punch 19-23
  punch: {
    dur: 1.05,
    keys: [[0, 16, 0, 0], [0.12, 17, 0, 0], [0.24, 18, 0, 0], [0.3, 19, 0, 0], [0.34, 20, 0, 0], [0.38, 21, 0, 0], [0.46, 22, 0, 0], [0.6, 23, 0, 0], [0.95, 8, 0, 0], [1.05, 8, 0, 0]],
    hits: [0.3]
  },
  // knee (109), knee up (110), long side kick (111), recover, chamber (112), high kick (113), follow-through (105), stand
  kicks: {
    dur: 1.3,
    keys: [[0, 109, 0, 0], [0.1, 110, 0.02, 0], [0.18, 111, 0.05, 0], [0.38, 126, 0.03, 0], [0.48, 112, 0.03, 0], [0.58, 113, 0.07, 0], [0.76, 105, 0.07, 0], [0.96, 126, 0.03, 0], [1.3, 8, 0, 0]],
    hits: [0.2, 0.6]
  },
  // crouch, push off, leap (101), arms wide at the top (102), tuck (106), knee up on the way down (103), land (100, 107)
  jump: {
    dur: 1.7,
    far: true,
    reach: 0.62,
    land: true,
    keys: [[0, 107, 0, 0], [0.14, 100, 0.01, 0], ...arc(0.26, 1.0, 0.02, 0.62, 0.95, [[0, 101], [0.22, 102], [0.45, 106], [0.65, 103], [0.9, 100]]), [1.06, 107, 0.62, 0], [1.3, 126, 0.62, 0], [1.7, 8, 0.62, 0]],
    hits: [1.0]
  },
  // crouch, leap (101), tuck at the top (106), knee up (103), the kick (104) on the way down, follow-through (105), land
  jumpkick: {
    dur: 1.3,
    far: true,
    reach: 0.25,
    keys: [[0, 107, 0, 0], [0.12, 100, 0.01, 0], ...arc(0.2, 0.8, 0.02, 0.26, 0.62, [[0, 101], [0.3, 106], [0.55, 103], [0.78, 104]]), [0.86, 105, 0.26, 0], [0.96, 107, 0.26, 0], [1.1, 126, 0.26, 0], [1.3, 8, 0.26, 0]],
    hits: [0.72]
  },
  // arms out, then the mouth cycling through its open poses
  scream: {
    dur: 1.5,
    keys: [[0, 126, 0, 0], [0.1, 119, 0, 0], [0.24, 108, 0, 0], [0.36, 115, 0, 0], [0.48, 130, 0, 0], [0.6, 108, 0, 0], [0.72, 115, 0, 0], [0.84, 130, 0, 0], [0.96, 108, 0, 0], [1.08, 115, 0, 0], [1.2, 130, 0, 0], [1.5, 8, 0, 0]],
    hits: [],
    sonic: [0.16, 0.4, 0.64, 0.88, 1.12]
  }
};
// where things sit inside a cell (fractions of the cell)
const TITAN_FIST = { x: 0.88, y: 0.335 };
const TITAN_NECK = { x: 0.46, y: 0.22 };
const TITAN_FEET = 0.953;
const FIGHT_STAGE_MS = 1100;

// shorten an attack's timing by factor f (0.7 = 30% faster); keys, hits and length all scale together
const hasten = (def, f) => ({
  ...def,
  dur: def.dur * f,
  keys: def.keys.map(([t, ...rest]) => [t * f, ...rest]),
  hits: def.hits.map((h) => h * f),
  sonic: def.sonic ? def.sonic.map((h) => h * f) : undefined
});
ATTACKS.kicks = hasten(ATTACKS.kicks, 0.75);
ATTACKS.jumpkick = hasten(ATTACKS.jumpkick, 0.75);

export const LeviTitanOverlay = ({ isActive, onComplete, soundEnabled = true }) => {
  const canvasRef = useRef(null);
  const audioCtxRef = useRef(null);
  const spriteImgRef = useRef(null);
  const sliceImgRef = useRef(null);
  const titanImgRef = useRef(null);
  const titan3ImgRef = useRef(null);
  const smashImgRef = useRef(null);
  const escapeImgRef = useRef(null);
  const tornadoImgRef = useRef(null);
  const dashImgRef = useRef(null);
  const onCompleteRef = useRef(onComplete);
  const [spriteLoaded, setSpriteLoaded] = useState(false);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  // Audio: real recordings, in order of preference
  //   public/sounds/odm      CC0 wind loop + 13 short swishes (see SOURCES.txt there)
  //   public/sounds          the site's wind swooshes
  //   synthesized noise      only if neither has decoded yet
  const recordingsRef = useRef({ wind: null, swish: [], site: [], slash: [], clash: [], quake: null, custom: {} });
  const initAudio = useCallback(() => {
    if (!audioCtxRef.current) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) audioCtxRef.current = new AudioCtx();
    }
    if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume();
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    initAudio();
    const ctx = audioCtxRef.current;
    if (!ctx) return undefined;
    const load = (url, cb) => {
      fetch(url)
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('missing'))))
        .then((b) => ctx.decodeAudioData(b))
        .then((buf) => {
          if (!cancelled) cb(buf);
        })
        .catch(() => {});
    };
    load('/sounds/odm/wind-whoosh.ogg', (b) => {
      recordingsRef.current.wind = b;
    });
    for (let i = 1; i <= 13; i += 1) load(`/sounds/odm/swish-${i}.wav`, (b) => recordingsRef.current.swish.push(b));
    for (let i = 1; i <= 5; i += 1) load(`/sounds/wind-swoosh-${i}.mp3`, (b) => recordingsRef.current.site.push(b));
    // recorded blade slashes, metal impacts and a quake (public/sounds/titan, see SOURCES.txt there). Missing files are skipped.
    for (let i = 1; i <= 10; i += 1) {
      load(`/sounds/titan/slash-${i}.ogg`, (b) => recordingsRef.current.slash.push(b));
      load(`/sounds/titan/clash-${i}.ogg`, (b) => recordingsRef.current.clash.push(b));
    }
    // the sounds named by moment, in public/sounds/custom: used first wherever they exist
    const customFiles = {
      vibration: 'start vibration.mp3',
      drop: 'titan drop.mp3',
      roar: 'titan roar.mp3',
      neck: 'final neck slice.mp3',
      slice: 'nomal slice.mp3',
      metal: 'floraphonic-metal-whoosh-hit-4-201906.mp3',
      side: 'levi side swoosh-1.mp3',
      swoosh2: 'levi swoosh 2.mp3',
      turn: 'levi-change direction.mp3',
      rope: 'rope tight.mp3'
    };
    Object.entries(customFiles).forEach(([key, file]) =>
      load(`/sounds/custom/${encodeURIComponent(file)}`, (b) => {
        // some files are recorded very quietly: remember the peak so every one can be played at a comparable level
        let peak = 0;
        const d = b.getChannelData(0);
        for (let i = 0; i < d.length; i += 1) {
          const v = Math.abs(d[i]);
          if (v > peak) peak = v;
        }
        b.peakLevel = peak || 1;
        recordingsRef.current.custom[key] = b;
      })
    );
    load('/sounds/titan/quake.flac', (b) => {
      recordingsRef.current.quake = b;
    });
    return () => {
      cancelled = true;
    };
  }, [initAudio]);

  const playSound = useCallback((type) => {
    if (!soundEnabled) return;
    try {
      initAudio();
      const ctx = audioCtxRef.current;
      if (!ctx) return;
      const now = ctx.currentTime;
      const rec = recordingsRef.current;
      const pick = (list) => list[Math.floor(Math.random() * list.length)];

      // play a recording with a short attack and an exponential release; long files start at a random point
      const clip = (buf, rate, gain, dur, at = 0) => {
        const t0 = now + at;
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const r = rate * (0.95 + Math.random() * 0.1);
        src.playbackRate.value = r;
        const len = Math.min(dur, buf.duration / r);
        const off = Math.random() * Math.max(0, buf.duration - len * r);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(gain, t0 + Math.min(0.12, len * 0.2));
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
        src.connect(g);
        g.connect(ctx.destination);
        src.start(t0, off, len * r);
      };
      // a named recording, played once as it is, level-matched; gain 1 is full level
      const whole = (buf, gain, offset = 0, dur = null) => {
        const len = Math.max(0.05, Math.min(dur === null ? buf.duration - offset : dur, buf.duration - offset));
        const k = Math.min(24, 0.9 / (buf.peakLevel || 1));
        const g = ctx.createGain();
        g.gain.setValueAtTime(gain * k, now);
        g.gain.setValueAtTime(gain * k, now + Math.max(0, len - 0.25));
        g.gain.linearRampToValueAtTime(0.0001, now + len);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.connect(g);
        g.connect(ctx.destination);
        src.start(now, offset, len);
        return true;
      };
      // your own recordings, one per moment. Anything without one falls through to the older sounds below.
      const cu = rec.custom;
      const mine = {
        rumble: () => cu.vibration && whole(cu.vibration, 0.8, 2.0, 2.6),
        roar: () => cu.roar && whole(cu.roar, 0.7),
        titanFall: () => cu.drop && whole(cu.drop, 0.9),
        titanLand: () => cu.drop && whole(cu.drop, 0.55, 0, 1.6),
        smashHard: () => cu.drop && whole(cu.drop, 0.95, 0, 1.8),
        slice: () => cu.neck && whole(cu.neck, 0.9),
        sliceStart: () => cu.slice && whole(cu.slice, 0.65),
        hitSlice: () => cu.slice && whole(cu.slice, 0.22),
        titanPunch: () => cu.swoosh2 && whole(cu.swoosh2, 0.16),
        swing: () => cu.side && whole(cu.side, 0.2),
        gasBlast: () => cu.swoosh2 && whole(cu.swoosh2, 0.28),
        wallLatch: () => cu.rope && whole(cu.rope, 0.2),
        turn: () => cu.turn && whole(cu.turn, 0.5),
        climbSwoosh: () => cu.swoosh2 && whole(cu.swoosh2, 0.22, 0.1, 1.0)
      };
      if (mine[type] && mine[type]()) return;
      const synth = (rate, gain, dur) => {
        const n = Math.floor(ctx.sampleRate * dur);
        const nb = ctx.createBuffer(1, n, ctx.sampleRate);
        const d = nb.getChannelData(0);
        for (let i = 0; i < n; i += 1) d[i] = Math.random() * 2 - 1;
        const src = ctx.createBufferSource();
        src.buffer = nb;
        const f = ctx.createBiquadFilter();
        f.type = 'bandpass';
        f.Q.value = 1.1;
        f.frequency.setValueAtTime(500 * rate, now);
        f.frequency.exponentialRampToValueAtTime(2600 * rate, now + dur * 0.55);
        f.frequency.exponentialRampToValueAtTime(900 * rate, now + dur);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(gain * 0.7, now + dur * 0.3);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        src.connect(f);
        f.connect(g);
        g.connect(ctx.destination);
        src.start(now);
      };
      // a short, sharp swish: a wire or blade cutting air
      const swish = (rate, gain) => {
        if (rec.swish.length) clip(pick(rec.swish), rate, gain, 0.4);
        else if (rec.site.length) clip(pick(rec.site), rate * 1.4, gain * 0.5, 0.35);
        else synth(rate * 1.5, gain * 0.5, 0.3);
      };
      // sustained wind rushing past
      const wind = (rate, gain, dur) => {
        if (rec.wind) clip(rec.wind, rate, gain, dur);
        else if (rec.site.length) clip(pick(rec.site), rate, gain * 0.7, dur);
        else synth(rate, gain * 0.7, dur);
      };
      const thud = (f0, f1, dur, gain) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(f0, now);
        o.frequency.exponentialRampToValueAtTime(f1, now + dur);
        g.gain.setValueAtTime(gain, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.02);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(now);
        o.stop(now + dur + 0.04);
      };

      if (type === 'hookLaunch') {
        if (!rec.clash.length) thud(110, 60, 0.06, 0.16);
        swish(1.05, 0.7);
      } else if (type === 'hookBig') {
        swish(0.75, 0.9);
        wind(0.85, 0.25, 1.2);
      } else if (type === 'wallLatch') {
        // the grip: the anchor biting. A recorded metal hit when there is one, a thud otherwise.
        if (rec.clash.length) clip(pick(rec.clash), 1.25, 0.5, 0.4);
        else thud(150, 48, 0.14, 0.34);
      } else if (type === 'swing') {
        wind(0.95, 0.2, 1.3);
      } else if (type === 'cableRelease') {
        swish(1.2, 0.5);
      } else if (type === 'gasBlast') {
        wind(1, 0.3, 1.1);
        swish(0.9, 0.55);
      } else if (type === 'surge') {
        wind(0.85, 0.3, 2.4);
      } else if (type === 'titanStep') {
        thud(78, 42, 0.11, 0.2);
      } else if (type === 'titanPunch') {
        swish(0.7, 0.8);
        thud(95, 38, 0.22, 0.5);
      } else if (type === 'slice') {
        if (rec.slash.length) {
          // the final slash: a recorded blade stroke, then metal on bone a hair later
          clip(pick(rec.slash), 1, 1.0, 0.9);
          if (rec.clash.length) clip(pick(rec.clash), 0.9, 0.75, 0.9, 0.05);
        } else {
          swish(1.7, 0.95);
          swish(1.3, 0.6);
        }
      } else if (type === 'rumble' && rec.quake) {
        clip(rec.quake, 1, 0.95, 1.5);
        thud(70, 30, 0.3, 0.22);
      } else if (type === 'rumble') {
        // earth shaking: a very low saw through a low-pass, with a few heavy thuds
        const o = ctx.createOscillator();
        const lp = ctx.createBiquadFilter();
        const g = ctx.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(44, now);
        o.frequency.exponentialRampToValueAtTime(26, now + 1.0);
        lp.type = 'lowpass';
        lp.frequency.value = 130;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(0.5, now + 0.1);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 1.05);
        o.connect(lp);
        lp.connect(g);
        g.connect(ctx.destination);
        o.start(now);
        o.stop(now + 1.1);
        thud(70, 30, 0.3, 0.4);
      } else if (type === 'roar') {
        wind(0.5, 0.65, 1.1);
        const o = ctx.createOscillator();
        const lp = ctx.createBiquadFilter();
        const g = ctx.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(170, now);
        o.frequency.exponentialRampToValueAtTime(78, now + 1.0);
        lp.type = 'lowpass';
        lp.frequency.value = 520;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(0.16, now + 0.12);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
        o.connect(lp);
        lp.connect(g);
        g.connect(ctx.destination);
        o.start(now);
        o.stop(now + 1.15);
      } else if (type === 'titanFall') {
        thud(70, 32, 0.4, 0.55);
        wind(0.7, 0.35, 0.9);
      }
    } catch {
      // audio is optional
    }
  }, [initAudio, soundEnabled]);

  const playSoundRef = useRef(playSound);
  useEffect(() => {
    playSoundRef.current = playSound;
  }, [playSound]);

  // Three sheets: Levi's swing sheet (row 1 has the painted wire removed), the slice sheet and the Titan sheet.
  useEffect(() => {
    let n = 0;
    const done = () => {
      n += 1;
      if (n === 8) setSpriteLoaded(true);
    };
    const load = (src, ref, fallback) => {
      const img = new Image();
      img.onload = () => {
        ref.current = img;
        done();
      };
      img.onerror = () => {
        if (fallback) load(fallback, ref);
      };
      img.src = src;
    };
    load('/levi-ascend-sheet.png', spriteImgRef, '/levi-portfolio-master.png');
    load('/levi-slice2-sheet.png', sliceImgRef);
    load('/titan2-sheet.png', titanImgRef);
    load('/titan3-sheet.png', titan3ImgRef);
    load('/titan-smash-sheet.png', smashImgRef);
    load('/levi-escape-sheet.png', escapeImgRef);
    load('/levi-tornado-sheet.png', tornadoImgRef);
    load('/titan-dashpunch-sheet.png', dashImgRef);
  }, []);

  useEffect(() => {
    if (!isActive || !spriteLoaded) return undefined;

    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      const id = setTimeout(() => onCompleteRef.current && onCompleteRef.current(), 700);
      return () => clearTimeout(id);
    }

    const canvas = canvasRef.current;
    const ctx = canvas && canvas.getContext('2d');
    if (!canvas || !ctx) return undefined;
    const sheet = spriteImgRef.current;
    const sliceSheet = sliceImgRef.current;
    const titanSheet = titanImgRef.current;
    const titan3Sheet = titan3ImgRef.current;
    const smashSheet = smashImgRef.current;
    const escapeSheet = escapeImgRef.current;
    const tornadoSheet = tornadoImgRef.current;
    const dashSheet = dashImgRef.current;
    // in the fight the hooks are quick and many: only the rope tightening is heard each time, not the swings and pushes too
    const play = (name) => {
      if ((name === 'swing' || name === 'gasBlast') && S && S.kind !== 'climb' && S.stage > 0) return;
      // the rope tightening is a detail, not a beat: the first grip, then only now and then
      if (name === 'wallLatch') {
        S.latchCount = (S.latchCount || 0) + 1;
        if (S.latchCount !== 1 && S.latchCount % 5 !== 0) return;
      }
      if (playSoundRef.current) playSoundRef.current(name);
    };

    let music = null;
    let musicVol = 0;
    if (soundEnabled) {
      try {
        music = new Audio(MUSIC_SRC);
        music.volume = 0;
        music.loop = true;
        music.onerror = () => {
          music = null;
        };
        const pr = music.play();
        if (pr && pr.catch) pr.catch(() => {});
      } catch {
        music = null;
      }
    }

    // The page runs under `html { zoom: .85 }`, so size everything from the canvas's own rect: it, element rects,
    // scrollY and innerHeight then all share one pixel space.
    let viewW = 0;
    let viewH = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const fit = () => {
      const r = canvas.getBoundingClientRect();
      viewW = r.width;
      viewH = r.height;
      canvas.width = Math.round(viewW * dpr);
      canvas.height = Math.round(viewH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
    };
    fit();
    window.addEventListener('resize', fit);

    // Scroll is driven by the camera only.
    const block = (e) => e.preventDefault();
    window.addEventListener('wheel', block, { passive: false });
    window.addEventListener('touchmove', block, { passive: false });

    const startScroll = window.scrollY;
    const maxScroll = Math.max(startScroll, document.documentElement.scrollHeight - window.innerHeight);
    const renderSize = clamp(viewW * 0.136 * 0.9, 115, 173); // 10% smaller than the first version
    const k = renderSize / CELL;

    // ── Anchors: real element edges, in page coordinates ───────────────────────
    const cands = [];
    document.querySelectorAll('h1,h2,h3,h4,img,figure,article,[data-project-id],.project-card,.sector-card,.timeline-card,.tool-pill').forEach((el) => {
      if (el.closest('footer, nav')) return;
      let r = el.getBoundingClientRect();
      if (r.width < 60 || r.height < 18) return;
      // Headings are block-wide boxes, so hook the real text: the last line's extent.
      if (/^H[1-4]$/.test(el.tagName)) {
        const range = document.createRange();
        range.selectNodeContents(el);
        const lines = range.getClientRects();
        if (lines.length) r = lines[lines.length - 1];
      }
      cands.push({ el, left: r.left, right: r.right, bottom: r.bottom + startScroll, used: false });
    });

    const pickAnchor = (p, hop, side) => {
      const axDes = clamp(p.x + side * 0.13 * viewW, renderSize * 0.7, viewW - renderSize * 0.7);
      const ayDes = p.y - hop * 1.0;
      let best = null;
      let bestScore = Infinity;
      for (const c of cands) {
        if (c.used || c.bottom > p.y - 0.12 * viewH) continue;
        for (const edge of ['l', 'r']) {
          const ax = clamp(edge === 'l' ? c.left + 16 : c.right - 16, renderSize * 0.7, viewW - renderSize * 0.7);
          const score = Math.abs(ax - axDes) * 0.8 + Math.abs(c.bottom - ayDes) * 1.5;
          if (score < bestScore) {
            bestScore = score;
            best = { x: ax, y: c.bottom - 3, el: c.el, cand: c };
          }
        }
      }
      // no element at about the right height: hook a point in the visible screen instead of a short hop
      if (!best || Math.abs(best.y - ayDes) > 0.14 * viewH) return { x: axDes, y: ayDes, el: null, cand: null };
      best.cand.used = true;
      return best;
    };

    // ── Start position: on the button that was pressed ─────────────────────────
    const btn = document.querySelector('button[aria-label="Scroll back to top"]');
    const br = btn ? btn.getBoundingClientRect() : null;
    const start = {
      x: br ? br.left + br.width / 2 : viewW - 90,
      y: (br ? br.top : viewH - 80) + startScroll - renderSize * 0.5
    };

    // ── World state ────────────────────────────────────────────────────────────
    const S = {
      phase: 'CROUCH',
      t: 0,
      stage: 0,
      p: { ...start },
      v: { x: 0, y: 0 },
      rot: 0,
      rotTarget: 0,
      facing: start.x > viewW / 2 ? -1 : 1,
      faceVis: start.x > viewW / 2 ? -1 : 1, // eased facing: passes through 0, so a turn reads as a flip
      endT: null,
      row: ROW.CROUCH,
      col: 0,
      animT: 0,
      side: start.x > viewW / 2 ? -1 : 1,
      plan: null, // { anchor, hop }
      hook: null, // flight
      reel: null,
      smokeT: 0,
      kind: 'climb',
      climbDone: 0,
      justFought: false,
      slice: null
    };
    const cam = { y: startScroll, v: 0, omega: 4.5, lp: S.p.y, target: startScroll, frozen: false };
    let camDraw = startScroll; // scroll as the browser actually applied it (snapped to device pixels)
    const yFinal = viewH * 0.42; // he climbs to about the header, then throws the last hook
    const D = Math.max(0, S.p.y - yFinal);
    const stageCount = clamp(Math.ceil(D / (0.8 * viewH)), 3, 5);
    const stageBudget = FREE_TIME ? FREE_STAGE_MS : (TOTAL_MS - CROUCH_MS - SURGE_MS) / stageCount;

    const ropes = []; // every wire currently on screen: { anchor, state, ... }
    const particles = [];
    const winds = []; // wind ribbons in page coordinates
    const trail = []; // recent poses, newest last: drives the ribbon and the afterimages
    let shake = 0;
    let tension = 0;
    // camera shake: the page itself jitters (scroll) and the canvas with it; strongest at the start, easing out
    const quake = { t: 1, dur: 0, amp: 0 };
    const startQuake = (dur, amp, snd = 'rumble') => {
      quake.t = 0;
      quake.dur = dur;
      quake.amp = amp;
      if (snd) play(snd);
    };
    // The page really bends where the sound front passes: a full-screen layer whose backdrop-filter displaces the pixels
    // behind it (SVG turbulence, blurred first so the warp is smooth), masked to a ring around each wavefront.
    // Chromium only; elsewhere the canvas bands carry the effect on their own.
    let warpSvg = document.getElementById('llv-sonic-defs');
    if (!warpSvg) {
      warpSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      warpSvg.setAttribute('id', 'llv-sonic-defs');
      warpSvg.setAttribute('width', '0');
      warpSvg.setAttribute('height', '0');
      warpSvg.style.position = 'absolute';
      warpSvg.innerHTML = '<filter id="llv-sonic" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.007 0.016" numOctaves="1" seed="7" result="n"/><feGaussianBlur in="n" stdDeviation="4" result="nb"/><feDisplacementMap in="SourceGraphic" in2="nb" scale="88" xChannelSelector="R" yChannelSelector="G"/></filter>';
      document.body.appendChild(warpSvg);
    }
    const warpEl = document.createElement('div');
    warpEl.setAttribute('aria-hidden', 'true');
    warpEl.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9990;display:none;backdrop-filter:url(#llv-sonic);-webkit-backdrop-filter:url(#llv-sonic);';
    document.body.appendChild(warpEl);
    const updateWarp = () => {
      const rings = particles.filter((q) => q.kind === 'sonic');
      if (!rings.length) {
        if (warpEl.style.display !== 'none') warpEl.style.display = 'none';
        return;
      }
      const masks = rings
        .map((q) => {
          const r = 14 + 430 * Math.pow(1 - q.life, 0.85);
          return `radial-gradient(circle at ${q.x.toFixed(1)}px ${(q.y - camDraw).toFixed(1)}px, transparent ${Math.max(0, r - 56).toFixed(1)}px, #000 ${r.toFixed(1)}px, transparent ${(r + 56).toFixed(1)}px)`;
        })
        .join(',');
      warpEl.style.display = 'block';
      warpEl.style.maskImage = masks;
      warpEl.style.webkitMaskImage = masks;
      warpEl.style.opacity = String(clamp(Math.max(...rings.map((q) => q.life)) * 1.2, 0, 1));
    };
    const mainEl = document.querySelector('main');
    const shakeEnv = (amp) => {
      if (!mainEl) return;
      mainEl.style.transform = amp > 0.05 ? `translate(${((Math.random() * 2 - 1) * amp).toFixed(2)}px, ${((Math.random() * 2 - 1) * amp).toFixed(2)}px)` : '';
    };
    let elapsed = 0;
    let finished = false;
    let raf = 0;

    const socketPos = () => {
      const sk = SOCKETS[S.row] || SOCKETS[1];
      const kx = S.faceVis * sk.x * k;
      const ky = sk.y * k;
      const c = Math.cos(S.rot);
      const s = Math.sin(S.rot);
      return { x: S.p.x + kx * c - ky * s, y: S.p.y + kx * s + ky * c };
    };

    const burst = (x, y, n, speed, colors, size = 3) => {
      for (let i = 0; i < n; i += 1) {
        const a = Math.random() * Math.PI * 2;
        const sp = speed * (0.4 + Math.random() * 0.8);
        particles.push({ kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, life: 1, decay: 2.4 + Math.random() * 1.2, size, color: colors[i % colors.length] });
      }
    };

    const glow = (el) => {
      if (!el || !el.animate) return;
      if (el.getBoundingClientRect().height > viewH * 0.8) return;
      el.animate(
        [{ boxShadow: '0 0 0 rgba(244,162,97,0)' }, { boxShadow: '0 0 26px rgba(244,162,97,0.6)', offset: 0.3 }, { boxShadow: '0 0 0 rgba(244,162,97,0)' }],
        { duration: 520, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }
      );
    };

    // ── Titan ──────────────────────────────────────────────────────────────────
    const Ti = { on: false, mode: 'off', t: 0, side: -1, flip: 1, ts: 0, cx: 0, x: 0, xStart: 0, topW: 0, frame: 0, alpha: 1, atk: 0, walkT: 1.25, lastStep: -1, gap: null, dy: 0, vibe: 0, atkDef: null, fired: null, lunge: 1, intro: false };
    const fistPos = () => ({ x: Ti.cx + Ti.flip * (TITAN_FIST.x - 0.5) * Ti.ts * TITAN_ASPECT, y: Ti.topW + TITAN_FIST.y * Ti.ts });
    const neckPos = () => ({ x: Ti.cx + Ti.flip * (TITAN_NECK.x - 0.5) * Ti.ts * TITAN_ASPECT, y: Ti.topW + TITAN_NECK.y * Ti.ts });

    const spawnTitan = () => {
      // cell height; about 1:1 with the 384px source cells: bigger than this and the pixel art goes soft
      const ts = clamp(Math.min(viewH * 0.6, viewW * 0.56) * 0.81, 178, 340); // 10% smaller than before
      const side = Math.random() < 0.5 ? -1 : 1; // the edge he walks in from; he ends up in the middle and turns to face Levi
      // the camera holds from here: the Titan is pinned where it will settle
      cam.frozen = true;
      cam.target = cam.y + cam.v / cam.omega;
      // his ground line sits a little higher on screen: 0.93 of the height below
      const cx = viewW / 2;
      const xStart = side < 0 ? -0.7 * ts : viewW + 0.7 * ts;
      Object.assign(Ti, { on: true, mode: 'walk', t: 0, side, flip: -side, faceVis: -side, zoneSide: Math.random() < 0.5 ? -1 : 1, ts, cx, x: xStart, xStart, topW: cam.target + 0.93 * viewH - TITAN_FEET * ts, frame: 0, alpha: 1, atk: 0, lastStep: -1, dy: 0, vibe: 0, lunge: 1, intro: false });
    };

    // Which way he turns, how far a jump has to carry him, and where he will stand when the attack is over.
    const planAttack = (key, target) => {
      const def = ATTACKS[key];
      const w = Ti.ts * TITAN_ASPECT;
      const flip = target ? (target.x >= Ti.cx ? 1 : -1) : Ti.flip;
      let lunge = 1;
      if (def.far && target) {
        const F = Ti.cx + flip * (TITAN_FIST.x - 0.5) * w;
        const need = ((target.x - F) * flip) / (w * def.reach);
        const room = (flip > 0 ? viewW * 0.8 - Ti.cx : Ti.cx - viewW * 0.2) / (w * def.reach);
        lunge = clamp(need, 0.8, Math.max(0.8, Math.min(1.6, room)));
      }
      const dxEnd = def.keys[def.keys.length - 1][2];
      return { flip, lunge, endCx: clamp(Ti.cx + flip * dxEnd * w * lunge, viewW * 0.2, viewW * 0.8) };
    };

    // key: which attack. target: where Levi is hanging; he turns to face it, and a jump is scaled to land on it
    const titanAttack = (key, target) => {
      if (!Ti.on || Ti.mode !== 'idle') return;
      const def = ATTACKS[key];
      const pl = planAttack(key, target);
      Ti.mode = 'atk';
      Ti.t = 0;
      Ti.atkDef = def;
      Ti.atk += 1;
      Ti.fired = { hits: 0, sonic: 0, roar: false };
      Ti.flip = pl.flip;
      Ti.lunge = pl.lunge;
    };

    // a strike lands on the spot where Levi was hanging; wherever the Titan has moved to counts
    const titanImpact = (def) => {
      const F = fistPos();
      const sxp = F.x + (Ti.x - Ti.cx);
      const syp = F.y + Ti.dy;
      shake = 8;
      play('titanPunch');
      burst(sxp, syp, 16, 400, ['#E9C46A', '#FAF7F2', '#F4A261'], 3);
      if (def && def.land) {
        // a heavy landing: the ground jumps, and dust rolls out from the feet
        startQuake(0.9, 10, null);
        play(def.hard ? 'smashHard' : 'titanLand');
        if (def.hard) burst(Ti.x, Ti.topW + TITAN_FEET * Ti.ts, 40, 520, ['#7d7366', '#a89b8a', '#4a3f36', '#FAF7F2'], 4);
        const gy = Ti.topW + TITAN_FEET * Ti.ts;
        burst(Ti.x, gy, 30, 360, ['#a89b8a', '#7d7366', '#FAF7F2'], 3);
      }
      Ti.gap = Math.hypot(S.p.x - sxp, S.p.y - syp);
    };

    // one ring of sound leaves the mouth, in the direction he faces
    const sonicRing = () => {
      const w = Ti.ts * TITAN_ASPECT;
      const mx = Ti.x + Ti.flip * 0.2 * w;
      const my = Ti.topW + Ti.dy + 0.19 * Ti.ts;
      particles.push({ kind: 'sonic', x: mx, y: my, vx: 0, vy: 0, dir: Ti.flip, life: 1, decay: 1.25, size: 0 });
      // every ring hits the screen: a short jolt of its own
      if (quake.t >= quake.dur) {
        quake.t = 0;
        quake.dur = 0.3;
        quake.amp = 5;
      }
      shake = Math.max(shake, 5);
      // dust shaken loose from above
      for (let i = 0; i < 5; i += 1) {
        particles.push({ kind: 'spark', x: Math.random() * viewW, y: cam.y + Math.random() * 40, vx: (Math.random() - 0.5) * 40, vy: 40 + Math.random() * 120, life: 1, decay: 0.7, size: 2, color: i % 2 ? '#a89b8a' : '#7d7366' });
      }
    };

    // Air does not flow in straight lines past a body: it parts around it, speeds up beside it and closes behind it as a
    // curl. These ribbons are streamlines of potential flow past a cylinder, laid along his direction of travel, each
    // ending in a small curl; thin at both ends and heaviest beside the body, like pen-pressure strokes in anime.
    const spawnWind = (sp) => {
      const dx = S.v.x / sp;
      const dy = S.v.y / sp;
      const nx = -dy;
      const ny = dx;
      const R = renderSize * 0.34;
      const side = Math.random() < 0.5 ? -1 : 1;
      const b = side * R * (1.6 + Math.random() * 0.9);
      const reach = R * (1.5 + Math.random() * 0.9);
      const n = 18;
      const pts = [];
      for (let i = 0; i < n; i += 1) {
        const t = i / (n - 1);
        const x = lerp(0.6 * R, -reach, t); // from beside him to behind him, never ahead and around
        let y = b;
        for (let k = 0; k < 6; k += 1) y = b + (R * R * y) / (x * x + y * y);
        pts.push({ x: S.p.x + dx * x + nx * y, y: S.p.y + dy * x + ny * y });
      }
      // the curl behind him
      let ang = Math.atan2(pts[n - 1].y - pts[n - 2].y, pts[n - 1].x - pts[n - 2].x);
      let cx = pts[n - 1].x;
      let cy = pts[n - 1].y;
      for (let j = 1; j <= 6; j += 1) {
        ang += side * 0.5;
        const step = R * 0.22 * (1 - j / 8);
        cx += Math.cos(ang) * step;
        cy += Math.sin(ang) * step;
        pts.push({ x: cx, y: cy });
      }
      winds.push({ pts, life: 1, decay: 2.8 + Math.random() * 1.2, w: 1.6 + Math.random() * 2.0 });
    };

    const stepTitan = (dt) => {
      if (!Ti.on) return;
      Ti.t += dt;
      const t = Ti.t;
      const w = Ti.ts * TITAN_ASPECT;
      // hard cuts between poses, on tight timings: that is how the sprites were drawn
      Ti.frameB = null;
      Ti.blend = 0;
      Ti.faceVis += (Ti.flip - Ti.faceVis) * (1 - Math.exp(-dt * 16));
      const cycle = (list, per) => {
        const f = t / per;
        const i = Math.floor(f);
        Ti.frame = list[i % list.length];
      };
      const seq = (list, per) => {
        const f = t / per;
        const i = Math.min(list.length - 1, Math.floor(f));
        Ti.frame = list[i];
      };
      // the page only vibrates while he screams
      Ti.vibe = Ti.mode === 'atk' && Ti.atkDef && Ti.atkDef.sonic && t > 0.1 && t < 1.4 ? 1 : 0;
      if (Ti.mode === 'walk') {
        const u = clamp(t / Ti.walkT, 0, 1);
        Ti.x = lerp(Ti.xStart, Ti.cx, 1 - Math.pow(1 - u, 2));
        cycle(TF.WALK, 0.07);
        const fi = Math.floor(t / 0.07);
        if (fi !== Ti.lastStep && fi % 4 === 0 && u < 1) {
          Ti.lastStep = fi;
          play('titanStep');
        }
        if (u >= 1) {
          Ti.mode = 'idle';
          Ti.t = 0;
          Ti.x = Ti.cx;
          if (!Ti.intro) {
            Ti.intro = true;
            titanAttack('scream', S.p);
          }
        }
      } else if (Ti.mode === 'idle') {
        cycle(TF.ROAR, 0.08);
      } else if (Ti.mode === 'atk') {
        const A = Ti.atkDef;
        let k = 0;
        while (k + 1 < A.keys.length && A.keys[k + 1][0] <= t) k += 1;
        const k0 = A.keys[k];
        const k1 = A.keys[Math.min(k + 1, A.keys.length - 1)];
        const u = k1[0] > k0[0] ? clamp((t - k0[0]) / (k1[0] - k0[0]), 0, 1) : 0;
        Ti.frame = k0[1];
        // in-between: the two keyed frames cross-fade while the body moves, when both come from the same sheet
        Ti.blend = k1[1] !== k0[1] && Math.floor(k0[1] / 100) === Math.floor(k1[1] / 100) ? { a: k0[1], b: k1[1], u } : null;
        Ti.x = Ti.cx + Ti.flip * lerp(k0[2], k1[2], u) * w * Ti.lunge;
        Ti.dy = lerp(k0[3], k1[3], u) * Ti.ts;
        if (A.sonic && !Ti.fired.roar) {
          Ti.fired.roar = true;
          play('roar');
        }
        while (Ti.fired.hits < A.hits.length && t >= A.hits[Ti.fired.hits]) {
          Ti.fired.hits += 1;
          titanImpact(A);
        }
        while (A.sonic && Ti.fired.sonic < A.sonic.length && t >= A.sonic[Ti.fired.sonic]) {
          Ti.fired.sonic += 1;
          sonicRing();
        }
        if (t >= A.dur) {
          // he stays where he landed
          Ti.mode = 'idle';
          Ti.t = 0;
          Ti.cx = clamp(Ti.x, viewW * 0.2, viewW * 0.8);
          Ti.x = Ti.cx;
          Ti.dy = 0;
        }
      } else if (Ti.mode === 'hit') {
        seq(TF.HIT, 0.32);
        Ti.dy = 0;
        Ti.x = lerp(Ti.x, Ti.cx, 0.2);
        if (t >= 0.96) {
          Ti.mode = 'stagger';
          Ti.t = 0;
        }
      } else if (Ti.mode === 'stagger') {
        seq(TF.STAGGER, 0.22);
        Ti.x = Ti.cx - Ti.flip * 0.05 * w * smooth(t / 0.45);
        if (t >= 0.45) {
          Ti.mode = 'kneel';
          Ti.t = 0;
        }
      } else if (Ti.mode === 'kneel') {
        seq(TF.KNEEL, 0.15);
        Ti.x = Ti.cx - Ti.flip * (0.05 + 0.07 * smooth(t / 0.45)) * w;
        if (t >= 0.45) {
          // he drops to the ground: the second quake
          Ti.mode = 'down';
          Ti.t = 0;
          startQuake(1.0, 11, null);
          play('titanFall');
          burst(Ti.x, Ti.topW + TITAN_FEET * Ti.ts, 26, 380, ['#a89b8a', '#7d7366', '#FAF7F2'], 3);
        }
      } else if (Ti.mode === 'down') {
        Ti.frame = TF.DOWN;
        Ti.x = Ti.cx - Ti.flip * 0.12 * w;
        if (t >= 0.9) {
          Ti.mode = 'fade';
          Ti.t = 0;
        }
      } else if (Ti.mode === 'fade') {
        Ti.frame = TF.DOWN;
        Ti.x = Ti.cx - Ti.flip * 0.12 * w;
        Ti.alpha = 1 - smooth(t / 0.8);
        if (t >= 0.8) Ti.on = false;
      }
    };

    // ── Stage control ──────────────────────────────────────────────────────────
    // hop kinds: climb = normal, F = swing into the fist zone, D = dodge away from a punch, S = the slice
    const shuffle = (list) => {
      const r = list.slice();
      for (let i = r.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [r[i], r[j]] = [r[j], r[i]];
      }
      return r;
    };
    const openJumps = 3 + (Math.random() < 0.5 ? 1 : 0); // side jumps before the Titan shows up
    // a round alternates near and far strikes: Levi hangs near, the Titan strikes near, he swings far, the Titan strikes far...
    // every strike plays once, from a random side; no kind twice in a row. Each entry: { key, side }
    const dodges = (() => {
      let list = [];
      for (const key of ['punch', 'kicks', 'jump', 'jumpkick', 'smash', 'dashpunch']) list.push({ key, side: Math.random() < 0.5 ? -1 : 1 });
      list = shuffle(list);
      for (let tries = 0; tries < 200; tries += 1) {
        const bad = list.findIndex((e, i) => i > 0 && list[i - 1].key === e.key);
        if (bad < 0) break;
        const j = Math.floor(Math.random() * list.length);
        [list[bad], list[j]] = [list[j], list[bad]];
      }
      return list;
    })();
    const swingsBack = 2 + (Math.random() < 0.5 ? 1 : 0);
    const sliceStage = openJumps + dodges.length + 1;
    const fightLast = sliceStage;
    const kindOf = (st) => (st < openJumps ? 'climb' : st === openJumps ? 'F' : st <= openJumps + dodges.length ? 'D' : st === sliceStage ? 'S' : 'climb');

    const planStage = () => {
      const kind = kindOf(S.stage);
      S.kind = kind;
      if (kind === 'climb') {
        if (S.justFought) {
          S.side = S.p.x < viewW / 2 ? 1 : -1; // back toward the middle
          S.justFought = false;
          cam.frozen = false;
        }
        const left = Math.max(1, stageCount - S.climbDone);
        // keep every anchor below the top margin of the screen, so the throw is always on screen
        const maxRise = Math.max(0.16 * viewH, S.p.y - cam.y - 0.1 * viewH);
        const hop = clamp((S.p.y - yFinal) / left, 0.3 * viewH, Math.min(0.85 * viewH, maxRise));
        const anchor = pickAnchor(S.p, hop, S.side);
        S.plan = { anchor, hop, Lf: 0 };
        S.side = -S.side;
        S.facing = anchor.x >= S.p.x ? 1 : -1;
        if (S.stage === 0) S.faceVis = S.facing;
        return;
      }
      if (!Ti.on && Ti.mode === 'off') spawnTitan();
      S.justFought = true;
      const F = fistPos();
      const N = neckPos();
      let anchor;
      let Lf;
      // Levi hangs on one side of the Titan or the other: near (within a punch) or far (a jump away)
      const w = Ti.ts * TITAN_ASPECT;
      // zones are measured from where the Titan will be standing once the current strike is over
      const after = kind === 'D' ? planAttack(dodges[S.stage - openJumps - 1].key, S.p).endCx : Ti.cx;
      const zoneX = (side, far) => clamp(after + side * (0.38 * w + (far ? 0.26 * viewW : 0)), viewW * 0.08, viewW * 0.92);
      const zoneY = Math.max(cam.y + 0.12 * viewH, F.y - 120);
      if (kind === 'F') {
        anchor = { x: zoneX(Ti.zoneSide, false), y: Math.max(cam.y + 0.12 * viewH, F.y - 140), el: null, cand: null };
        Lf = 140;
      } else if (kind === 'D') {
        // he dodges across to the other side of the Titan, into the spot the next strike will be aimed at.
        // The Titan strikes where he hangs now.
        const n = S.stage - openJumps - 1;
        const curSide = S.p.x >= Ti.cx ? 1 : -1; // which side of him Levi hangs now; the next zone is the other side of where he will stand
        const next = dodges[n + 1] ? dodges[n + 1].key : null;
        const nextFar = next ? !!ATTACKS[next].far : false;
        // a far strike comes from across him; a near one from either side, so the fight does not drift to one edge
        const nextSide = dodges[n + 1] ? dodges[n + 1].side : Math.random() < 0.5 ? 1 : -1;
        anchor = { x: zoneX(nextSide, nextFar), y: zoneY, el: null, cand: null, side: nextSide };
        Lf = 130;
      } else {
        anchor = { x: N.x, y: N.y - 0.12 * Ti.ts, el: null, cand: null }; // on the Titan's head
        Lf = 0;
      }
      S.plan = { anchor, hop: S.p.y - anchor.y, Lf, attack: kind === 'D' ? dodges[S.stage - openJumps - 1].key : null, target: { x: S.p.x, y: S.p.y } };
      S.facing = anchor.x >= S.p.x ? 1 : -1;
    };

    const startFire = () => {
      const a = S.plan.anchor;
      const from = socketPos();
      const dist = Math.hypot(a.x - from.x, a.y - from.y);
      const tf = clamp(dist / HOOK_SPEED, 0.18, 0.34);
      S.phase = 'FIRE';
      S.t = 0;
      S.row = ROW.AIM;
      S.hook = { anchor: a, from, tf, angle: Math.atan2(a.y - from.y, a.x - from.x), x: from.x, y: from.y };
      ropes.push({ state: 'FLY', hook: S.hook, anchor: a, age: 0 });
      play('hookLaunch');
      // the Titan winds up as Levi throws. A dodge also kicks him away from the spot the fist is aimed at.
      if (S.kind === 'F') {
        // tornado: starts at his hand as he throws and travels with the swing; the scream follows it onto the neck
        const N = neckPos();
        S.anim = { img: tornadoSheet, cw: TOR_CW, ch: TOR_CH, frames: 12, fps: 6.5, dur: 1.9, h: renderSize * LEVI_FIG * (TOR_CH / 166) * 1.9, flip: 1, age: 0, from: { x: from.x, y: from.y }, to: { x: N.x, y: N.y }, scream: false };
      }
      if (S.kind === 'D') {
        // slash escape: he slashes across and leaves in the direction he is going
        S.anim = { img: escapeSheet, cw: ESC_CW, ch: ESC_CH, frames: 12, fps: 6.5, dur: 12 / 6.5, h: renderSize * LEVI_FIG * (ESC_CH / 104), flip: S.facing, age: 0 };
        titanAttack(S.plan.attack, S.plan.target);
      }
      else if (S.kind === 'S') titanAttack('scream', S.p);
      if (S.kind === 'D') {
        S.v.x += S.facing * 420;
        S.v.y -= 180;
      }
    };

    const latchSlice = () => {
      const a = S.hook.anchor;
      const rope = ropes.find((r) => r.hook === S.hook);
      if (rope) {
        rope.state = 'TAUT';
        rope.age = 0;
        rope.twang = true;
        rope.hookAngle = S.hook.angle;
      }
      // a curve from here through the Titan's neck to a point behind him
      const P0 = { x: S.p.x, y: S.p.y };
      const N = neckPos();
      const E = { x: clamp(N.x - Ti.flip * 0.3 * Ti.ts, renderSize * 0.65, viewW - renderSize * 0.65), y: N.y + 0.2 * Ti.ts };
      const tc = 0.6;
      const b0 = (1 - tc) * (1 - tc);
      const b1 = 2 * tc * (1 - tc);
      const b2 = tc * tc;
      const C = { x: (N.x - b0 * P0.x - b2 * E.x) / b1, y: Math.max(cam.y + 0.06 * viewH, (N.y - b0 * P0.y - b2 * E.y) / b1) };
      S.slice = { P0, C, E, anchor: a, dur: SL_A + SL_B + SL_C, frame: 0, cut: false, freed: false };
      S.phase = 'SLICE';
      S.t = 0;
      S.facing = E.x > P0.x ? 1 : -1;
      S.faceVis = S.facing;
      shake = 3;
      play('wallLatch');
      play('swing');
      burst(a.x, a.y, 20, 420, ['#F4A261', '#FAF7F2', '#E9C46A']);
      particles.push({ kind: 'ring', x: a.x, y: a.y, vx: 0, vy: 0, life: 1, decay: 4.5, size: 0 });
    };

    const endSlice = () => {
      const Sl = S.slice;
      const rope = ropes.find((r) => r.state === 'TAUT' && r.anchor === Sl.anchor);
      if (rope) {
        rope.state = 'RETRACT';
        rope.age = 0;
      }
      S.v.x *= 0.3;
      S.v.y *= 0.3;
      S.stage += 1;
      S.phase = 'DASH';
      S.row = ROW.DASH;
      S.t = 0;
      S.slice = null;
      planStage();
    };

    const latch = () => {
      if (S.kind === 'S') {
        latchSlice();
        return;
      }
      if (S.kind === 'F') {
        // the tornado lands on the neck, where the Titan is hit
        const F = fistPos();
        burst(F.x, F.y, 22, 420, ['#FAF7F2', '#a8d8c0', '#E9C46A'], 3);
        shake = Math.max(shake, 6);
        play('titanPunch');
      }
      const a = S.hook.anchor;
      const rope = ropes.find((r) => r.hook === S.hook);
      const rx = S.p.x - a.x;
      const ry = S.p.y - a.y;
      const L0 = Math.max(60, Math.hypot(rx, ry));
      const th = Math.atan2(rx, ry);
      const vr = S.v.x * Math.sin(th) + S.v.y * Math.cos(th);
      const vt = S.v.x * Math.cos(th) - S.v.y * Math.sin(th);
      const T = Math.max(0.6, ((S.kind === 'climb' ? stageBudget : FIGHT_STAGE_MS) - DASH_MS - S.hook.tf * 1000) / 1000);
      const Lf = S.plan.Lf ? Math.min(S.plan.Lf, 0.55 * L0) : Math.max(70, 0.15 * L0); // climb: reel nearly to the anchor. Fight: stop where the plan says
      const v0 = Math.max(0, -vr) * 0.9; // keep the inward speed he already has: no jolt
      const a1 = 0.45;
      S.reel = {
        anchor: a, L: L0, Lf, th, om: vt / L0, v0, T, t: 0,
        vmax: Math.max(v0, (1.05 * (L0 - Lf)) / (T * (1 - a1 / 2))), ldot: v0
      };
      if (rope) {
        rope.state = 'TAUT';
        rope.age = 0;
        rope.twang = true;
        rope.hookAngle = S.hook.angle;
      }
      S.phase = 'REEL';
      S.t = 0;
      shake = 3;
      play('swing');
      burst(a.x, a.y, 28, 460, ['#F4A261', '#FAF7F2', '#E9C46A']);
      particles.push({ kind: 'ring', x: a.x, y: a.y, vx: 0, vy: 0, life: 1, decay: 4.5, size: 0 });
      glow(a.el);
      play('wallLatch');
    };

    const release = () => {
      const R = S.reel;
      const rope = ropes.find((r) => r.state === 'TAUT' && r.anchor === R.anchor);
      if (rope) {
        rope.state = 'RETRACT';
        rope.age = 0;
      }
      play('cableRelease');
      play('gasBlast');
      S.reel = null;
      S.stage += 1;
      if (S.kind === 'climb') {
        S.climbDone += 1;
      } else {
        S.v.x *= 0.35; // hang near the spot instead of flying off
        S.v.y *= 0.35;
      }
      // only once he is level with the header (page scrolled to the top, he is in the upper half) does the last hook go up
      const atHeader = cam.y < viewH * 0.25 && S.p.y - cam.y < viewH * 0.46;
      // two swings back after the fight, then one long rope carries him up the rest of the page
      if (S.kind === 'climb' && S.stage > fightLast && (atHeader || S.stage >= fightLast + swingsBack + 1)) {
        S.phase = 'SURGE';
        S.row = ROW.SURGE;
        S.col = 3; // arm raised, holding the rope: one fixed frame, so the hand never flaps
        S.facing = S.facing || 1;
        // the last hook goes straight up past the top of the page
        const from = socketPos();
        const anchor = { x: S.p.x, y: -viewH * 0.5, el: null };
        S.surgeHook = { anchor, from, tf: 0.3, angle: -Math.PI / 2, x: from.x, y: from.y };
        S.surgeRope = { state: 'FLY', hook: S.surgeHook, anchor, age: 0, hookAngle: -Math.PI / 2, big: true };
        ropes.push(S.surgeRope);
        play('hookBig');
        play('surge');
        play('climbSwoosh');
      } else {
        S.phase = 'DASH';
        S.row = ROW.DASH;
        planStage();
      }
      S.t = 0;
    };

    // ── Physics ────────────────────────────────────────────────────────────────
    const step = (dt) => {
      if (S.hitstop > 0) {
        S.hitstop -= dt;
        return;
      }
      if (S.anim) {
        S.anim.age += dt;
        if (S.anim && S.anim.img === escapeSheet && !S.anim.hit && S.anim.age >= 0.55) {
          // the slash passes the Titan
          S.anim.hit = true;
          play('hitSlice');
        }
        if (S.anim && S.anim.age >= S.anim.dur) S.anim = null;
        else if (S.anim.to && !S.anim.scream && S.anim.age >= S.anim.dur * 0.8) {
          // the swirl reaches the neck: the Titan screams
          S.anim.scream = true;
          play('hitSlice');
          if (Ti.mode === 'idle') titanAttack('scream', S.p);
        }
      }
      S.t += dt;
      stepTitan(dt);

      if (S.phase === 'CROUCH') {
        S.row = ROW.CROUCH;
        S.col = S.t > (CROUCH_MS - 90) / 1000 ? 1 : 0;
        if (S.t >= CROUCH_MS / 1000) {
          planStage();
          S.v.x = S.facing * 110;
          S.v.y = -420;
          play('gasBlast');
          startFire();
        }
      } else if (S.phase === 'FIRE') {
        // ballistic with a little gas: the hook is already in the air
        S.v.y += (GRAVITY - 1500) * dt;
        S.p.x += S.v.x * dt;
        S.p.y += S.v.y * dt;
        const h = S.hook;
        const u = clamp(S.t / h.tf, 0, 1);
        h.x = h.from.x + (h.anchor.x - h.from.x) * u;
        h.y = h.from.y + (h.anchor.y - h.from.y) * u;
        if (u >= 1) latch();
      } else if (S.phase === 'REEL') {
        const R = S.reel;
        R.t += dt;
        R.ldot = lerp(R.v0, R.vmax, smooth(R.t / (0.45 * R.T)));
        const Lprev = R.L;
        R.L = Math.max(40, R.L - R.ldot * dt);
        const Lsd = -(Lprev - R.L) / dt;
        // L'' theta + 2 L' theta' + g sin(theta) = 0, plus a touch of air drag
        R.om += (-(GRAVITY / R.L) * Math.sin(R.th) + 2 * (R.ldot / R.L) * R.om - 0.45 * R.om) * dt;
        R.om = clamp(R.om, -16, 16);
        R.th += R.om * dt;
        if (Math.abs(R.th) > 1.35) {
          R.th = Math.sign(R.th) * 1.35;
          R.om *= 0.3;
        }
        const sn = Math.sin(R.th);
        const cs = Math.cos(R.th);
        let px = R.anchor.x + R.L * sn;
        const xm = renderSize * 0.55;
        if (px < xm || px > viewW - xm) {
          // swinging into a side edge: bleed the swing off instead of leaving the screen
          px = clamp(px, xm, viewW - xm);
          R.th = Math.asin(clamp((px - R.anchor.x) / R.L, -1, 1));
          R.om *= 0.4;
        }
        S.p.x = px;
        S.p.y = R.anchor.y + R.L * Math.cos(R.th);
        S.v.x = Lsd * sn + R.L * R.om * cs;
        S.v.y = Lsd * cs - R.L * R.om * sn;
        if (R.L <= R.Lf || R.t >= R.T * 1.15) release();
      } else if (S.phase === 'DASH') {
        // in the fight he hangs and waits for the Titan: sideways speed dies out instead of carrying him to an edge
        if (S.justFought) S.v.x *= Math.exp(-5 * dt);
        S.v.y += (GRAVITY - 1200) * dt;
        S.p.x += S.v.x * dt;
        S.p.y += S.v.y * dt;
        // hang in the air until the camera has caught up and there is room above him for a big hop (or 0.8s passes),
        // then pick the anchor with that headroom
        const headroom = S.p.y - cam.y - 0.1 * viewH;
        const nk = kindOf(S.stage);
        let ready;
        if (nk !== 'climb') ready = S.t >= 0.28 && (nk === 'F' || Ti.mode === 'idle'); // the Titan must be standing again for a wind-up
        else if (S.stage > fightLast && S.stage <= fightLast + swingsBack) ready = S.t >= 0.45; // after the kill: quick swings back
        else ready = S.t >= DASH_MS / 1000 && (headroom >= 0.55 * viewH || S.t > 0.8);
        if (ready) {
          if (S.plan && S.plan.anchor.cand) S.plan.anchor.cand.used = false;
          S.side = -S.side;
          planStage();
          startFire();
        }
      } else if (S.phase === 'SLICE') {
        // Real time, three beats: a quick approach, a slow-motion slash that plays the spin and finish frames,
        // then a quick exit. The path crawls through the neck while the frames keep their pace.
        const Sl = S.slice;
        const T = S.t;
        let u;
        let f;
        if (T < SL_A) {
          u = 0.45 * (T / SL_A);
          f = SLICE_SEQ_A[Math.min(SLICE_SEQ_A.length - 1, Math.floor((T / SL_A) * SLICE_SEQ_A.length))];
        } else if (T < SL_A + SL_B) {
          if (!Sl.started) {
            Sl.started = true;
            play('sliceStart');
          }
          const k = (T - SL_A) / SL_B;
          u = 0.45 + 0.27 * k;
          f = SLICE_SEQ_B[Math.min(SLICE_SEQ_B.length - 1, Math.floor(k * SLICE_SEQ_B.length))];
        } else {
          const k = clamp((T - SL_A - SL_B) / SL_C, 0, 1);
          u = 0.72 + 0.28 * k;
          f = SLICE_SEQ_C[Math.min(SLICE_SEQ_C.length - 1, Math.floor(k * SLICE_SEQ_C.length))];
        }
        const w = 1 - u;
        const nx = w * w * Sl.P0.x + 2 * u * w * Sl.C.x + u * u * Sl.E.x;
        const ny = w * w * Sl.P0.y + 2 * u * w * Sl.C.y + u * u * Sl.E.y;
        S.v.x = (nx - S.p.x) / dt;
        S.v.y = (ny - S.p.y) / dt;
        S.p.x = nx;
        S.p.y = ny;
        Sl.frame = f;
        if (!Sl.cut && u >= 0.64) {
          Sl.cut = true;
          const N = neckPos();
          Ti.mode = 'hit';
          Ti.t = 0;
          shake = 10;
          S.hitstop = 0.14; // a beat of stillness as the head goes
          play('slice');
          burst(N.x, N.y, 56, 560, ['#FAF7F2', '#E9C46A', '#C1121F', '#FAF7F2']);
        }
        if (!Sl.freed && u >= 0.5) {
          Sl.freed = true;
          const rope = ropes.find((r) => r.state === 'TAUT' && r.anchor === Sl.anchor);
          if (rope) {
            rope.state = 'RETRACT';
            rope.age = 0;
          }
        }
        if (T >= SL_A + SL_B + SL_C) endSlice();
      } else if (S.phase === 'SURGE') {
        const h = S.surgeHook;
        const u = clamp(S.t / h.tf, 0, 1);
        h.x = h.from.x + (h.anchor.x - h.from.x) * u;
        h.y = h.from.y + (h.anchor.y - h.from.y) * u;
        if (u >= 1 && S.surgeRope.state === 'FLY') {
          S.surgeRope.state = 'TAUT';
          S.surgeRope.age = 0;
          S.surgeRope.twang = true;
        }
        if (u < 1) {
          S.v.y += (GRAVITY - 1500) * dt; // still coasting while the hook flies
        } else {
          // the reel hauls him straight up the rope; the wire holds his x
          const ramp = smooth((S.t - h.tf) / 0.9);
          S.v.y = clamp(S.v.y - 2400 * ramp * dt, -1900, 400);
          S.v.x += (-36 * (S.p.x - h.anchor.x) - 12 * S.v.x) * dt;
        }
        S.p.x += S.v.x * dt;
        S.p.y += S.v.y * dt;
      }


      // he is never allowed off screen while airborne
      if (S.phase === 'CROUCH' || S.phase === 'FIRE' || S.phase === 'DASH') {
        const m = renderSize * 0.55;
        const minY = cam.y + m;
        const maxY = cam.y + viewH - m * 0.8;
        if (S.p.y < minY) {
          S.p.y = minY;
          S.v.y = Math.max(S.v.y, 0);
        } else if (S.p.y > maxY) {
          S.p.y = maxY;
          S.v.y = Math.min(S.v.y, 0);
        }
        S.p.x = clamp(S.p.x, m, viewW - m);
      }

      // wind: while he really moves, streamlines of the air bend around his body
      {
        const sp = Math.hypot(S.v.x, S.v.y);
        if (sp > 480 && S.phase !== 'CROUCH' && S.phase !== 'SLICE' && winds.length < 4 && Math.random() < dt * (2.2 + 4 * clamp(sp / 1500, 0, 1))) spawnWind(sp);
      }
      for (let i = winds.length - 1; i >= 0; i -= 1) {
        winds[i].life -= winds[i].decay * dt;
        if (winds[i].life <= 0) winds.splice(i, 1);
      }
      // a low tension in the air while the Titan is on screen: drifting dust, now and then
      if (Ti.on && Ti.mode !== 'fade' && Ti.mode !== 'down' && Math.random() < dt * 7) {
        particles.push({ kind: 'mote', x: Math.random() * viewW, y: cam.y + Math.random() * viewH, vx: (Math.random() - 0.4) * 22, vy: -4 - Math.random() * 16, life: 1, decay: 0.35, size: 1.4 });
      }

      // a short sound each time he changes direction in the air
      if (S.lastFacing !== undefined && S.facing !== S.lastFacing && S.phase === 'DASH' && elapsed - (S.turnAt || -1000) > 1500) {
        S.turnAt = elapsed;
        play('turn');
      }
      S.lastFacing = S.facing;

      // turning: facing eases through zero, which reads as a flip around his vertical axis
      S.faceVis += (S.facing - S.faceVis) * (1 - Math.exp(-dt * 8));

      // in a dash he faces the way he is moving: a push forward is a turn toward the new direction
      if (S.phase === 'DASH' && Math.abs(S.v.x) > 120) S.facing = S.v.x > 0 ? 1 : -1;

      // he faces whichever side the rope or hook is on, and turns when the swing carries him past it
      if (S.phase === 'REEL' || S.phase === 'FIRE') {
        const ax = S.phase === 'REEL' ? S.reel.anchor.x : S.hook.anchor.x;
        const dxa = ax - S.p.x;
        if (Math.abs(dxa) > 36) S.facing = dxa > 0 ? 1 : -1;
      }

      // pose targets
      if (S.phase === 'REEL') {
        const dx = S.reel.anchor.x - S.p.x;
        const dy = S.reel.anchor.y - S.p.y;
        const phi = Math.atan2(dx, -dy);
        S.rotTarget = clamp(0.85 * (phi - S.facing * ARM_RAD), -0.7, 0.7);
        S.row = ROW.AIM;
      } else if (S.phase === 'FIRE') {
        const a = S.hook.anchor;
        const phi = Math.atan2(a.x - S.p.x, -(a.y - S.p.y));
        S.rotTarget = clamp(0.85 * (phi - S.facing * ARM_RAD), -0.7, 0.7);
        S.row = ROW.AIM;
      } else if (S.phase === 'DASH') {
        S.rotTarget = clamp(S.facing * Math.atan2(S.v.y, Math.max(Math.abs(S.v.x), 150)), -1.1, 1.1);
      } else if (S.phase === 'SURGE') {
        S.rotTarget = 0;
      } else {
        S.rotTarget = 0;
      }
      S.rot += (S.rotTarget - S.rot) * (1 - Math.exp(-dt * 16));

      // sprite frame
      if (S.phase !== 'CROUCH' && S.phase !== 'SURGE' && S.phase !== 'SLICE') {
        const frameMs = S.row === ROW.DASH ? 110 : S.row === ROW.SURGE ? 90 : 130;
        S.frameMs = frameMs;
        S.animT += dt * 1000;
        if (S.animT > frameMs) {
          S.animT = 0;
          S.col = (S.col + 1) % 4;
        }
      }

      // camera: critically damped follow. It carries Levi's momentum and settles without overshoot.
      // Levi's bobbing and swinging are low-passed, and the target only ever moves up (a ratchet), so the page
      // scrolls one way, smoothly, instead of following every wobble.
      cam.lp += (S.p.y - cam.lp) * (1 - Math.exp(-dt * 6));
      if (!cam.frozen) {
        // the camera leads him a little, so he stays low in the frame with the screen above him for the next hook,
        // but never so far that he drops off the bottom
        cam.target = Math.min(cam.target, clamp(cam.lp + clamp(S.v.y, -1200, 0) * 0.4 - viewH * CAM_FOLLOW, 0, startScroll));
      }
      // during the fight the camera holds, except that he may never drop off the bottom
      cam.target = Math.max(cam.target, S.p.y - viewH * 0.86);
      const target = S.phase === 'SURGE' ? 0 : cam.target;
      cam.omega = S.phase === 'SURGE' ? 5 : 4.5;
      const acc = cam.omega * cam.omega * (target - cam.y) - 2 * cam.omega * cam.v;
      cam.v = clamp(cam.v + acc * dt, -2200, 0);
      cam.y = clamp(cam.y + cam.v * dt, 0, maxScroll);

      // particles + ropes
      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const q = particles[i];
        q.life -= q.decay * dt;
        if (q.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        if (q.kind === 'spark') q.vy += 900 * dt;
        if (q.kind === 'puff') {
          // vapour: air drag slows it, warm gas rises a little, and it expands as it thins out
          const drag = Math.exp(-1.9 * dt);
          q.vx *= drag;
          q.vy = q.vy * drag - 36 * dt;
          q.size += q.grow * dt;
        }
        q.x += q.vx * dt;
        q.y += q.vy * dt;
      }
      for (let i = ropes.length - 1; i >= 0; i -= 1) {
        ropes[i].age += dt;
        if (ropes[i].state === 'RETRACT' && ropes[i].age > 0.22) ropes.splice(i, 1);
      }
      shake = Math.max(0, shake - dt * 14);
    };

    // ── Drawing ────────────────────────────────────────────────────────────────
    const WIRE = '#F4A261';
    const sx = (wx) => wx;
    const sy = (wy) => wy - camDraw;

    // ── Rope. A taut line is straight and stays straight. In flight it carries one shallow S-curve that flattens as the
    // hook closes in. The bite kicks it once and a critically damped spring settles it with no ringing. A released
    // line is reeled back into the gear straight, like a wire coming back onto a drum.
    const ROPE_N = 18;
    const HOOK_LEN = 22; // gear-hook length in its own units (tip at 0, eyelet at -HOOK_LEN)
    const HOOK_S = 0.8;
    const HOOK_BIG = 1.25;

    const hookTail = (x, y, ang, hs) => ({ x: x - Math.cos(ang) * HOOK_LEN * hs, y: y - Math.sin(ang) * HOOK_LEN * hs });

    const updateRopes = (dtRaw) => {
      const dt = clamp(dtRaw, 0.001, 1 / 30);
      const sock = socketPos();
      for (const r of ropes) {
        const a = r.anchor;
        const hs = r.big ? HOOK_BIG : HOOK_S;
        if (r.A === undefined) {
          r.A = 0;
          r.Av = 0;
          r.sgn = Math.random() < 0.5 ? -1 : 1;
        }
        let head;
        let ang;
        r.fade = 1;
        if (r.state === 'FLY') {
          const h = r.hook;
          head = { x: h.x, y: h.y };
          ang = h.angle;
        } else if (r.state === 'TAUT') {
          head = { x: a.x, y: a.y };
          ang = r.hookAngle;
        } else {
          const u = clamp(r.age / 0.22, 0, 1);
          head = { x: lerp(a.x, sock.x, smooth(u)), y: lerp(a.y, sock.y, smooth(u)) };
          ang = r.hookAngle || 0;
          r.fade = 1 - smooth(u) * 0.6;
        }
        r.head = head;
        r.ang = ang;
        r.hs = hs;
        const end = hookTail(head.x, head.y, ang, hs);
        const dist = Math.hypot(end.x - sock.x, end.y - sock.y);
        const nx = -(end.y - sock.y) / (dist || 1);
        const ny = (end.x - sock.x) / (dist || 1);

        let aT = 0;
        let droop = 0;
        if (r.state === 'FLY') {
          const u = clamp(S.t / r.hook.tf, 0, 1);
          aT = r.sgn * 0.06 * dist * Math.pow(1 - u, 1.5);
          droop = 0.03 * dist * (1 - u);
        } else if (r.state === 'TAUT') {
          droop = 0.01 * dist * Math.exp(-r.age * 9);
        } else {
          droop = 0.015 * dist;
        }
        if (r.twang) {
          // the bite: one kick that settles, not a wobble
          r.twang = false;
          r.Av += r.sgn * dist * (r.big ? 1.0 : 0.7);
        }
        const k = 240;
        const c = 2 * 1.15 * Math.sqrt(k);
        r.Av += (-k * (r.A - aT) - c * r.Av) * dt;
        r.A += r.Av * dt;
        r.A = clamp(r.A, -0.1 * dist - 6, 0.1 * dist + 6);

        if (!r.pts) r.pts = Array.from({ length: ROPE_N }, () => ({ x: 0, y: 0 }));
        for (let i = 0; i < ROPE_N; i += 1) {
          const t = i / (ROPE_N - 1);
          const off = r.A * Math.sin(2 * Math.PI * t);
          r.pts[i].x = lerp(sock.x, end.x, t) + nx * off;
          r.pts[i].y = lerp(sock.y, end.y, t) + ny * off + droop * Math.sin(Math.PI * t);
        }
      }
    };

    const drawRope = (r) => {
      const p = r.pts;
      if (!p) return;
      const ws = r.big ? 1.5 : 1;
      ctx.save();
      ctx.globalAlpha = clamp(r.fade, 0, 1);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(sx(p[0].x), sy(p[0].y));
      for (let i = 1; i < ROPE_N - 1; i += 1) {
        const mx = (p[i].x + p[i + 1].x) / 2;
        const my = (p[i].y + p[i + 1].y) / 2;
        ctx.quadraticCurveTo(sx(p[i].x), sy(p[i].y), sx(mx), sy(my));
      }
      ctx.lineTo(sx(p[ROPE_N - 1].x), sy(p[ROPE_N - 1].y));
      ctx.strokeStyle = 'rgba(20,16,12,0.34)';
      ctx.lineWidth = 2.8 * ws;
      ctx.stroke();
      ctx.strokeStyle = WIRE;
      ctx.lineWidth = 1.15 * ws;
      ctx.stroke();
      // braided texture: two thin strands spiralling along the rope
      ctx.lineWidth = 0.7 * ws;
      ctx.setLineDash([2.4, 2.4]);
      ctx.lineDashOffset = 0;
      ctx.strokeStyle = 'rgba(255,236,200,0.7)';
      ctx.stroke();
      ctx.lineDashOffset = 2.4;
      ctx.strokeStyle = 'rgba(120,60,20,0.45)';
      ctx.stroke();
      ctx.setLineDash([]);
      drawHook(sx(r.head.x), sy(r.head.y), r.ang, r.hs);
      ctx.restore();
    };

    // ODM anchor: a faceted steel spearhead (lit upper half, shaded lower half, bright ridge), two long swept-back fins,
    // a dark collar, a short shaft and the eyelet the wire is tied to. Tip at the origin, pointing +x.
    const drawHook = (hx, hy, angle, hs = HOOK_S) => {
      ctx.save();
      ctx.translate(hx, hy);
      ctx.rotate(angle);
      ctx.scale(hs, hs);
      const poly = (pts, fill) => {
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
      };
      // fins
      poly([[-5, -1.2], [-14, -6.8], [-12.5, -1.8]], '#4b545e');
      poly([[-5, 1.2], [-14, 6.8], [-12.5, 1.8]], '#363d45');
      // spearhead
      poly([[0, 0], [-7.5, -3.3], [-11, -1.5], [-11, 0]], '#d4dce4');
      poly([[0, 0], [-7.5, 3.3], [-11, 1.5], [-11, 0]], '#6a747f');
      // collar and shaft
      poly([[-11, -2.5], [-13, -2.5], [-13, 2.5], [-11, 2.5]], '#2d343b');
      poly([[-13, -1.7], [-19.5, -1.7], [-19.5, 1.7], [-13, 1.7]], '#5b656f');
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(-19.5, -1.7, 6.5, 0.7);
      // ridge and tip glint
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 0.55;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-10.5, 0);
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.fillRect(-0.9, -0.45, 1.3, 0.9);
      // eyelet
      ctx.strokeStyle = '#a3adb8';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(-HOOK_LEN + 0.9, 0, 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    };

    // Every Titan sheet is drawn so its own measured feet line (alpha bottom, per sheet) sits on the same ground.
    // ground = top + 0.966 * ts (the walk sheet's feet). frac = where the feet sit inside that sheet's cell.
    const drawTitan = () => {
      if (!Ti.on || Ti.alpha <= 0.01) return;
      const top = Ti.topW + Ti.dy - camDraw;
      const ground = top + 0.966 * Ti.ts;
      const one = (frame, alpha) => {
        let img;
        let cw;
        let ch;
        let fid;
        let dh;
        let frac;
        let cols = TITAN_COLS;
        if (frame >= 300) {
          // dash punch: Titan skin height measured at 191 px of a 348 px cell, matched to the walk sheet (0.674 of ts)
          img = dashSheet; cw = DASH_CW; ch = DASH_CH; fid = frame - 300;
          dh = Ti.ts * 1.228; frac = 0.85;
        } else if (frame >= 200) {
          img = smashSheet; cw = SMASH_CW; ch = SMASH_CH; fid = frame - 200; cols = 10; // one row of 10: frames 8 and 9 are the ground smash
          dh = Ti.ts * 0.97; frac = 0.902;
        } else if (frame >= 100) {
          img = titan3Sheet; cw = TITAN_CW; ch = TITAN_CH; fid = frame - 100;
          dh = Ti.ts; frac = 0.909;
        } else {
          img = titanSheet; cw = TITAN_CW; ch = TITAN_CH; fid = frame;
          dh = Ti.ts; frac = 0.966;
        }
        const dw = (dh * cw) / ch;
        const cellTop = ground - frac * dh;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(Ti.x, cellTop + dh / 2);
        ctx.scale(Ti.faceVis, 1);
        ctx.drawImage(img, (fid % cols) * cw, Math.floor(fid / cols) * ch, cw, ch, -dw / 2, -dh / 2, dw, dh);
        ctx.restore();
      };
      if (Ti.mode === 'atk' && Ti.blend) {
        one(Ti.blend.a, Ti.alpha * (1 - Ti.blend.u));
        one(Ti.blend.b, Ti.alpha * Ti.blend.u);
      } else {
        one(Ti.frame, Ti.alpha);
      }
    };

    const drawActor = () => {
      if (S.anim) {
        const A = S.anim;
        const idx = Math.min(A.frames - 1, Math.floor(A.age * A.fps));
        const hw = (A.h * A.cw) / A.ch;
        ctx.save();
        // a travelling swirl moves from A to B along the swing; a fixed one sits where it was set
        const k = A.to ? smooth(A.age / A.dur) : 0;
        const ax = A.to ? lerp(A.from.x, A.to.x, k) : A.at ? A.at.x : S.p.x;
        const ay = A.to ? lerp(A.from.y, A.to.y, k) : A.at ? A.at.y : S.p.y;
        ctx.translate(sx(ax), sy(ay));
        ctx.scale(A.flip, 1);
        // in-between: the next frame of the strip fades in over the current one (same strip, so the same size)
        const raw = A.age * A.fps;
        const f = raw >= A.frames - 1 ? 0 : raw - Math.floor(raw);
        ctx.globalAlpha = 1 - f;
        ctx.drawImage(A.img, idx * A.cw, 0, A.cw, A.ch, -hw / 2, -A.h / 2, hw, A.h);
        if (f > 0) {
          ctx.globalAlpha = f;
          ctx.drawImage(A.img, Math.min(A.frames - 1, idx + 1) * A.cw, 0, A.cw, A.ch, -hw / 2, -A.h / 2, hw, A.h);
        }
        ctx.restore();
        return;
      }
      if (S.phase === 'SLICE' && S.slice) {
        const dh = renderSize * SLICE_SCALE;
        const dw = (dh * SLICE_CW) / SLICE_CH;
        const f = S.slice.frame;
        ctx.save();
        ctx.translate(sx(S.p.x), sy(S.p.y));
        ctx.scale(S.faceVis, 1);
        ctx.drawImage(sliceSheet, (f % SLICE_COLS) * SLICE_CW, Math.floor(f / SLICE_COLS) * SLICE_CH, SLICE_CW, SLICE_CH, -dw / 2, -dh / 2, dw, dh);
        ctx.restore();
        return;
      }
      let kx = 1;
      let ky = 1;
      if (S.phase === 'CROUCH') {
        const u = smooth(S.t / (CROUCH_MS / 1000));
        kx = 1 + 0.05 * u;
        ky = 1 - 0.07 * u;
      } else if (S.phase === 'FIRE' && S.t < 0.1) {
        ky = 1 + 0.05 * (1 - S.t / 0.1); // stretch out of the hop
      }
      ctx.save();
      ctx.translate(sx(S.p.x), sy(S.p.y));
      ctx.rotate(S.rot);
      ctx.scale(S.faceVis * kx, ky);
      const rs = renderSize * (ROW_SIZE[S.row] || 1);
      // in-between: the next column of the same row fades in over the current one while the frame timer runs
      const fr = S.phase === 'CROUCH' || S.phase === 'SURGE' || S.phase === 'SLICE' ? 0 : clamp(S.animT / (S.frameMs || 130), 0, 1);
      ctx.globalAlpha = 1 - fr;
      ctx.drawImage(sheet, S.col * CELL, S.row * CELL, CELL, CELL, -rs / 2, -rs / 2, rs, rs);
      if (fr > 0) {
        ctx.globalAlpha = fr;
        ctx.drawImage(sheet, ((S.col + 1) % 4) * CELL, S.row * CELL, CELL, CELL, -rs / 2, -rs / 2, rs, rs);
      }
      ctx.restore();
    };

    // Simple trail: one thin line along the path he just travelled, fading out behind him.
    // Only while he goes straight up. No trail on sideways swings or turns.
    const drawTrail = () => {
      if (trail.length < 4) return;
      const speed = Math.hypot(S.v.x, S.v.y);
      const sf = clamp((speed - 160) / 700, 0, 1);
      if (sf <= 0.03 || Math.abs(S.v.y) < 2 * Math.abs(S.v.x)) return;
      const n = trail.length;
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgb(250,247,242)';
      ctx.lineWidth = 1.6;
      for (let i = 1; i < n; i += 1) {
        const t = i / (n - 1);
        ctx.globalAlpha = 0.4 * sf * t;
        ctx.beginPath();
        ctx.moveTo(sx(trail[i - 1].x), sy(trail[i - 1].y + renderSize * 0.12));
        ctx.lineTo(sx(trail[i].x), sy(trail[i].y + renderSize * 0.12));
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };

    const draw = () => {
      ctx.clearRect(0, 0, viewW, viewH);
      ctx.save();
      if (shake > 0) ctx.translate((Math.random() * 2 - 1) * shake, (Math.random() * 2 - 1) * shake);

      // tension: the edges of the screen darken while the Titan is up
      tension += ((Ti.on && Ti.mode !== 'fade' && Ti.mode !== 'down' ? 1 : 0) - tension) * 0.04;
      if (tension > 0.02) {
        const vg = ctx.createRadialGradient(viewW / 2, viewH / 2, Math.min(viewW, viewH) * 0.35, viewW / 2, viewH / 2, Math.hypot(viewW, viewH) * 0.55);
        vg.addColorStop(0, 'rgba(8,4,4,0)');
        vg.addColorStop(1, `rgba(8,4,4,${(0.42 * tension).toFixed(3)})`);
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, viewW, viewH);
      }

      drawTitan();
      drawTrail();

      // vapour: soft expanding discs, hot cream -> warm orange -> grey as they cool
      for (const q of particles) {
        if (q.kind !== 'puff') continue;
        const px = sx(q.x);
        const py = sy(q.y);
        const rr = Math.max(1, q.size * 0.5);
        const a = clamp(q.life, 0, 1);
        ctx.globalAlpha = a * 0.5;
        ctx.fillStyle = q.life > 0.65 ? 'rgb(250,247,242)' : q.life > 0.35 ? 'rgb(244,170,110)' : 'rgb(168,158,148)';
        ctx.beginPath();
        ctx.arc(px, py, rr, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = a * 0.22;
        ctx.beginPath();
        ctx.arc(px, py, rr * 1.7, 0, Math.PI * 2);
        ctx.fill();
      }
      // wind streaks
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgb(250,247,242)';
      ctx.lineWidth = 1.4;
      for (const q of particles) {
        if (q.kind !== 'streak') continue;
        ctx.globalAlpha = clamp(q.life, 0, 1) * 0.5;
        ctx.beginPath();
        ctx.moveTo(sx(q.x), sy(q.y));
        ctx.lineTo(sx(q.x) - q.vx * q.len, sy(q.y) - q.vy * q.len);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // wind ribbons: one smooth filled stroke each, pointed at both ends and heaviest beside the body
      ctx.fillStyle = 'rgb(236,244,255)';
      for (const w of winds) {
        const m = w.pts.length;
        const fade = clamp(w.life, 0, 1);
        const left = [];
        const right = [];
        for (let i = 0; i < m; i += 1) {
          const p0 = w.pts[Math.max(0, i - 1)];
          const p1 = w.pts[Math.min(m - 1, i + 1)];
          const tx = p1.x - p0.x;
          const ty = p1.y - p0.y;
          const tl = Math.hypot(tx, ty) || 1;
          const t = i / (m - 1);
          const hw = (w.w * 0.5 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.1)), 0.9)) + 0.05;
          left.push([sx(w.pts[i].x) - (ty / tl) * hw, sy(w.pts[i].y) + (tx / tl) * hw]);
          right.push([sx(w.pts[i].x) + (ty / tl) * hw, sy(w.pts[i].y) - (tx / tl) * hw]);
        }
        ctx.globalAlpha = fade * 0.5;
        ctx.beginPath();
        ctx.moveTo(left[0][0], left[0][1]);
        for (let i = 1; i < m; i += 1) ctx.lineTo(left[i][0], left[i][1]);
        for (let i = m - 1; i >= 0; i -= 1) ctx.lineTo(right[i][0], right[i][1]);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // dust in the air
      ctx.fillStyle = 'rgb(205,192,176)';
      for (const q of particles) {
        if (q.kind !== 'mote') continue;
        ctx.globalAlpha = Math.sin(Math.PI * clamp(q.life, 0, 1)) * 0.4;
        ctx.fillRect(sx(q.x), sy(q.y), q.size, q.size);
      }
      ctx.globalAlpha = 1;

      // sound: nothing is drawn for the scream itself. The wave is the page bending under it (updateWarp), plus the shake,
      // the vignette and the dust.

      // impact rings
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = 'rgb(250,247,242)';
      for (const q of particles) {
        if (q.kind !== 'ring') continue;
        ctx.globalAlpha = clamp(q.life, 0, 1) * 0.7;
        ctx.beginPath();
        ctx.arc(sx(q.x), sy(q.y), 5 + 30 * (1 - q.life), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // wires
      for (const r of ropes) drawRope(r);

      // nitrogen push: a thin, almost straight jet from the hips, opposite to where the gas is pushing him
      {
        let gas = 0;
        if (S.phase === 'REEL' && S.reel) gas = 0.3 + 0.7 * smooth(S.reel.t / (0.45 * S.reel.T));
        else if (S.phase === 'SURGE') gas = 1;
        else if (S.phase === 'DASH' && S.t < 0.22) gas = 0.6 * (1 - S.t / 0.22);
        if (gas > 0.05) {
          const sp = Math.hypot(S.v.x, S.v.y);
          const dx = sp > 120 ? -S.v.x / sp : 0;
          const dy = sp > 120 ? -S.v.y / sp : 1;
          const len = renderSize * (0.22 + 0.4 * gas) * (0.92 + Math.random() * 0.16);
          for (const side of [-1, 1]) {
            const x0 = sx(S.p.x) + side * renderSize * 0.07;
            const y0 = sy(S.p.y) + renderSize * 0.12;
            const grad = ctx.createLinearGradient(x0, y0, x0 + dx * len, y0 + dy * len);
            grad.addColorStop(0, `rgba(235,245,255,${0.75 * gas})`);
            grad.addColorStop(1, 'rgba(235,245,255,0)');
            ctx.strokeStyle = grad;
            ctx.lineWidth = 2;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(x0, y0);
            ctx.lineTo(x0 + dx * len, y0 + dy * len);
            ctx.stroke();
          }
        }
      }

      drawActor();

      // sparks on top
      for (const q of particles) {
        if (q.kind !== 'spark') continue;
        ctx.globalAlpha = clamp(q.life, 0, 1);
        ctx.fillStyle = q.color;
        ctx.fillRect(Math.round(sx(q.x)), Math.round(sy(q.y)), q.size, q.size);
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    };

    // ── Loop ───────────────────────────────────────────────────────────────────
    const finish = () => {
      if (finished) return;
      finished = true;
      window.scrollTo({ top: 0, behavior: 'instant' });
      onCompleteRef.current && onCompleteRef.current();
    };

    startQuake(2.0, 9);

    let last = performance.now();
    const loop = (now) => {
      if (finished) return;
      const frame = Math.min(0.033, (now - last) / 1000);
      last = now;
      elapsed += frame * 1000;

      // fixed substeps keep the pendulum stable
      const steps = Math.max(1, Math.ceil(frame / 0.004));
      for (let i = 0; i < steps; i += 1) step(frame / steps);

      trail.push({ x: S.p.x, y: S.p.y, t: elapsed, rot: S.rot, face: S.faceVis, row: S.row, col: S.col });
      while (trail.length > 2 && elapsed - trail[0].t > 320) trail.shift();
      let jy = 0;
      if (quake.t < quake.dur) {
        quake.t += frame;
        const amp = quake.amp * Math.pow(Math.max(0, 1 - quake.t / quake.dur), 0.8);
        jy = (Math.random() * 2 - 1) * amp;
        shake = Math.max(shake, amp * 0.7);
      }
      camDraw = Math.max(0, Math.round((cam.y + jy) * dpr) / dpr);
      window.scrollTo({ top: camDraw, left: 0, behavior: 'instant' });
      shakeEnv(Ti.vibe > 0 ? 5.5 * Ti.vibe : 0);
      updateWarp();
      updateRopes(frame);
      draw();

      if (music) {
        const want = S.endT === null ? 0.5 : 0.5 * (1 - smooth(S.endT / 0.8));
        musicVol += (want - musicVol) * (1 - Math.exp(-frame * 3));
        music.volume = clamp(musicVol, 0, 1);
      }
      if (S.phase === 'SURGE' && S.endT === null && sy(S.p.y) < renderSize * 0.3) S.endT = 0;
      const gone = S.phase === 'SURGE' && sy(S.p.y) < -renderSize * 0.65 && cam.y < 1.5;
      if (gone || (!FREE_TIME && elapsed > TOTAL_MS + 900) || elapsed > 90000) {
        finish();
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      finished = true;
      cancelAnimationFrame(raf);
      if (music) {
        music.pause();
        music.src = '';
      }
      window.removeEventListener('resize', fit);
      shakeEnv(0);
      warpEl.remove();
      window.removeEventListener('wheel', block);
      window.removeEventListener('touchmove', block);
    };
  }, [isActive, spriteLoaded]);

  if (!isActive) return null;

  // inset-0 + 100%: `w-screen h-screen` would be 85% of the viewport under `html { zoom: .85 }`.
  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-[9999]"
      style={{ width: '100%', height: '100%' }}
      aria-hidden="true"
    />
  );
};
