import React, { useEffect, useRef, useState, useCallback } from 'react';

/**
 * LeviAscendOverlay: ODM gear ascent back to the top of the page.
 *
 * Everything lives in page (world) coordinates. Levi is a point mass with real rope physics, and the page scroll is a
 * camera that follows him through a critically damped spring, so the screen is dragged by his pull and carries his momentum.
 *
 *   CROUCH  anticipation, then a small hop
 *   FIRE    hook flies to a real element edge while Levi coasts under gravity (+ a little gas)
 *   REEL    variable-length pendulum around the anchor: the winch ramps up smoothly, gravity swings him,
 *           shortening the rope speeds the swing (angular momentum), and he is released at full speed
 *   DASH    ballistic gas burst until the next hook
 *   SURGE   gas-assisted rise to the top of the screen while the camera settles on scrollY = 0, then a fade
 *
 * Budget: crouch 400ms + n stages + surge 1700ms = 5600ms nominal (about 6.5s on screen), whatever the page length. He never leaves the screen.
 */

const CELL = 280;
const ROW = { CROUCH: 0, AIM: 1, DASH: 2, SURGE: 4 };
// Grip of the raised hand per pose (row 1 aiming, row 4 holding the rope overhead), in sprite-cell px from the centre.
const SOCKETS = { 1: { x: 46.5, y: -49.5 }, 4: { x: 23.5, y: -92.5 } };
// Direction the raised arm points, measured from straight up (rad).
const ARM_RAD = 0.96;

const GRAVITY = 2000; // px/s^2
// Testing: no time limit. Every stage gets FREE_STAGE_MS, so nothing is squeezed to fit a budget.
// Set FREE_TIME = false to go back to a fixed total of TOTAL_MS.
const FREE_TIME = true;
const FREE_STAGE_MS = 1500;
const TOTAL_MS = 5600;
const CROUCH_MS = 400;
const SURGE_MS = 1700; // final rise + hold + fade
const DASH_MS = 310; // hang time between hooks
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

export const LeviAscendOverlay = ({ isActive, onComplete, soundEnabled = true }) => {
  const canvasRef = useRef(null);
  const audioCtxRef = useRef(null);
  const spriteImgRef = useRef(null);
  const onCompleteRef = useRef(onComplete);
  const [spriteLoaded, setSpriteLoaded] = useState(false);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  // Audio: real recordings, in order of preference
  //   public/sounds/odm      CC0 wind loop + 13 short swishes (see SOURCES.txt there)
  //   public/sounds          the site's wind swooshes
  //   synthesized noise      only if neither has decoded yet
  const recordingsRef = useRef({ wind: null, swish: [], site: [] });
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
      const clip = (buf, rate, gain, dur) => {
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const r = rate * (0.95 + Math.random() * 0.1);
        src.playbackRate.value = r;
        const len = Math.min(dur, buf.duration / r);
        const off = Math.random() * Math.max(0, buf.duration - len * r);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(gain, now + Math.min(0.12, len * 0.2));
        g.gain.exponentialRampToValueAtTime(0.0001, now + len);
        src.connect(g);
        g.connect(ctx.destination);
        src.start(now, off, len * r);
      };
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
        thud(110, 60, 0.06, 0.16);
        swish(1.05, 0.7);
      } else if (type === 'hookBig') {
        swish(0.75, 0.9);
        wind(0.85, 0.5, 1.2);
      } else if (type === 'wallLatch') {
        thud(150, 48, 0.14, 0.34);
      } else if (type === 'swing') {
        wind(0.95, 0.4, 1.3);
      } else if (type === 'cableRelease') {
        swish(1.2, 0.5);
      } else if (type === 'gasBlast') {
        wind(1, 0.6, 1.1);
        swish(0.9, 0.55);
      } else if (type === 'surge') {
        wind(0.85, 0.7, 2.4);
      }
    } catch {
      // audio is optional
    }
  }, [initAudio, soundEnabled]);

  const playSoundRef = useRef(playSound);
  useEffect(() => {
    playSoundRef.current = playSound;
  }, [playSound]);

  // Spritesheet: row 1 has the wire painted into the art removed, so the drawn rope is the only rope.
  useEffect(() => {
    const load = (src, fallback) => {
      const img = new Image();
      img.onload = () => {
        spriteImgRef.current = img;
        setSpriteLoaded(true);
      };
      img.onerror = () => {
        if (fallback) load(fallback);
      };
      img.src = src;
    };
    load('/levi-ascend-sheet.png', '/levi-portfolio-master.png');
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
    const play = (name) => playSoundRef.current && playSoundRef.current(name);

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
    const renderSize = clamp(viewW * 0.136, 128, 192);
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
      const axDes = clamp(p.x + side * 0.2 * viewW, renderSize * 0.7, viewW - renderSize * 0.7);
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
      smokeT: 0
    };
    const cam = { y: startScroll, v: 0, omega: 4.5, lp: S.p.y, target: startScroll };
    let camDraw = startScroll; // scroll as the browser actually applied it (snapped to device pixels)
    const yFinal = viewH * 0.42; // he climbs to about the header, then throws the last hook
    const D = Math.max(0, S.p.y - yFinal);
    const stageCount = clamp(Math.ceil(D / (0.8 * viewH)), 3, 5);
    const stageBudget = FREE_TIME ? FREE_STAGE_MS : (TOTAL_MS - CROUCH_MS - SURGE_MS) / stageCount;

    const ropes = []; // every wire currently on screen: { anchor, state, ... }
    const particles = [];
    const trail = []; // recent poses, newest last: drives the ribbon and the afterimages
    let shake = 0;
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

    // ── Stage control ──────────────────────────────────────────────────────────
    const planStage = () => {
      // keep side-jumping until he is level with the header, however many hops that takes
      const left = Math.max(1, stageCount - S.stage);
      // keep every anchor below the top margin of the screen, so the throw is always on screen
      const maxRise = Math.max(0.16 * viewH, S.p.y - cam.y - 0.1 * viewH);
      const hop = clamp((S.p.y - yFinal) / left, 0.3 * viewH, Math.min(0.85 * viewH, maxRise));
      const anchor = pickAnchor(S.p, hop, S.side);
      S.plan = { anchor, hop };
      S.side = -S.side;
      S.facing = anchor.x >= S.p.x ? 1 : -1;
      if (S.stage === 0) S.faceVis = S.facing;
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
    };

    const latch = () => {
      const a = S.hook.anchor;
      const rope = ropes.find((r) => r.hook === S.hook);
      const rx = S.p.x - a.x;
      const ry = S.p.y - a.y;
      const L0 = Math.max(60, Math.hypot(rx, ry));
      const th = Math.atan2(rx, ry);
      const vr = S.v.x * Math.sin(th) + S.v.y * Math.cos(th);
      const vt = S.v.x * Math.cos(th) - S.v.y * Math.sin(th);
      const T = Math.max(0.6, (stageBudget - DASH_MS - S.hook.tf * 1000) / 1000);
      const Lf = Math.max(70, 0.15 * L0); // reel nearly to the anchor: bigger rise per hop
      const v0 = Math.max(0, -vr) * 0.9; // keep the inward speed he already has: no jolt
      const a1 = 0.45;
      S.reel = {
        anchor: a, L: L0, Lf, th, om: vt / L0, v0, T, t: 0,
        vmax: Math.max(v0, (1.05 * (L0 - Lf)) / (T * (1 - a1 / 2))), ldot: v0
      };
      if (rope) {
        rope.state = 'TAUT';
        rope.age = 0;
        rope.hookAngle = S.hook.angle;
      }
      S.phase = 'REEL';
      S.t = 0;
      shake = 3;
      play('swing');
      burst(a.x, a.y, 28, 460, ['#F4A261', '#FAF7F2', '#E9C46A']);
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
      // only once he is level with the header (page scrolled to the top, he is in the upper half) does the last hook go up
      const atHeader = cam.y < viewH * 0.25 && S.p.y - cam.y < viewH * 0.46;
      if (atHeader || S.stage >= stageCount + 8) {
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
      } else {
        S.phase = 'DASH';
        S.row = ROW.DASH;
        planStage();
      }
      S.t = 0;
    };

    // ── Physics ────────────────────────────────────────────────────────────────
    const step = (dt) => {
      S.t += dt;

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
        S.v.y += (GRAVITY - 1200) * dt;
        S.p.x += S.v.x * dt;
        S.p.y += S.v.y * dt;
        // hang in the air until the camera has caught up and there is room above him for a big hop (or 0.8s passes),
        // then pick the anchor with that headroom
        const headroom = S.p.y - cam.y - 0.1 * viewH;
        if (S.t >= DASH_MS / 1000 && (headroom >= 0.55 * viewH || S.t > 0.8)) {
          if (S.plan && S.plan.anchor.cand) S.plan.anchor.cand.used = false;
          S.side = -S.side;
          planStage();
          startFire();
        }
      } else if (S.phase === 'SURGE') {
        const h = S.surgeHook;
        const u = clamp(S.t / h.tf, 0, 1);
        h.x = h.from.x + (h.anchor.x - h.from.x) * u;
        h.y = h.from.y + (h.anchor.y - h.from.y) * u;
        if (u >= 1 && S.surgeRope.state === 'FLY') {
          S.surgeRope.state = 'TAUT';
          S.surgeRope.age = 0;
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

      // turning: facing eases through zero, which reads as a flip around his vertical axis
      S.faceVis += (S.facing - S.faceVis) * (1 - Math.exp(-dt * 8));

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
      if (S.phase !== 'CROUCH' && S.phase !== 'SURGE') {
        const frameMs = S.row === ROW.DASH ? 110 : S.row === ROW.SURGE ? 90 : 130;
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
      // the camera leads him a little, so he stays low in the frame with the screen above him for the next hook,
      // but never so far that he drops off the bottom
      cam.target = Math.min(cam.target, clamp(cam.lp + clamp(S.v.y, -1200, 0) * 0.4 - viewH * CAM_FOLLOW, 0, startScroll));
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
        if (ropes[i].state === 'RETRACT' && ropes[i].age > 0.14) ropes.splice(i, 1);
      }
      shake = Math.max(0, shake - dt * 14);
    };

    // ── Drawing ────────────────────────────────────────────────────────────────
    const WIRE = '#F4A261';
    const sx = (wx) => wx;
    const sy = (wy) => wy - camDraw;

    const drawWire = (x0, y0, x1, y1, sag, droop, vib, ws = 1) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const segs = 22;
      ctx.beginPath();
      for (let i = 0; i <= segs; i += 1) {
        const t = i / segs;
        const bump = Math.sin(Math.PI * t);
        const o = sag * bump + vib * bump;
        const px = x0 + dx * t + nx * o;
        const py = y0 + dy * t + ny * o + droop * bump;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(20,16,12,0.38)';
      ctx.lineWidth = 3.4 * ws;
      ctx.stroke();
      ctx.strokeStyle = WIRE;
      ctx.lineWidth = 1.5 * ws;
      ctx.stroke();
    };

    // Piton: the tip sits on the anchor and the body trails back along the direction of travel.
    const drawHook = (hx, hy, angle, hs = 1.3) => {
      ctx.save();
      ctx.translate(hx, hy);
      ctx.rotate(angle);
      ctx.scale(hs, hs);
      ctx.translate(-9, 0);
      ctx.fillStyle = '#475569';
      ctx.fillRect(-8, -2.5, 7, 5);
      ctx.fillStyle = '#E07A5F';
      ctx.fillRect(-1, -5, 4, 10);
      ctx.fillStyle = '#FAF7F2';
      ctx.fillRect(3, -8, 3.5, 5);
      ctx.fillRect(3, 3, 3.5, 5);
      ctx.fillStyle = '#E9C46A';
      ctx.fillRect(6, -10, 3.5, 3.5);
      ctx.fillRect(6, 7, 3.5, 3.5);
      ctx.fillStyle = '#F4A261';
      ctx.fillRect(9, -2.5, 2.5, 5);
      ctx.restore();
    };

    const drawActor = () => {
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
      ctx.drawImage(sheet, S.col * CELL, S.row * CELL, CELL, CELL, -renderSize / 2, -renderSize / 2, renderSize, renderSize);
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

      // wires
      const sock = socketPos();
      const ex = sx(sock.x);
      const ey = sy(sock.y);
      for (const r of ropes) {
        const a = r.anchor;
        if (r.state === 'FLY') {
          const h = r.hook;
          const u = clamp(S.t / h.tf, 0, 1);
          const dist = Math.hypot(h.x - sock.x, h.y - sock.y);
          const slack = Math.pow(1 - u, 1.4);
          drawWire(ex, ey, sx(h.x), sy(h.y), dist * 0.16 * slack, 22 * slack, 0, r.big ? 1.5 : 1);
          drawHook(sx(h.x), sy(h.y), h.angle, r.big ? 1.9 : 1.3);
        } else if (r.state === 'TAUT') {
          const vib = 7 * Math.exp(-r.age * 8) * Math.sin(r.age * Math.PI * 2 * 26);
          drawWire(ex, ey, sx(a.x), sy(a.y), 0, 0, vib, r.big ? 1.5 : 1);
          drawHook(sx(a.x), sy(a.y), r.hookAngle, r.big ? 1.9 : 1.3);
        } else {
          const u = clamp(r.age / 0.14, 0, 1);
          const tx = lerp(a.x, sock.x, smooth(u));
          const ty = lerp(a.y, sock.y, smooth(u));
          ctx.globalAlpha = 1 - u;
          drawWire(ex, ey, sx(tx), sy(ty), 0, 6 * u, 0);
          drawHook(sx(tx), sy(ty), r.hookAngle || 0);
          ctx.globalAlpha = 1;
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
      camDraw = Math.round(cam.y * dpr) / dpr;
      window.scrollTo({ top: camDraw, left: 0, behavior: 'instant' });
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
