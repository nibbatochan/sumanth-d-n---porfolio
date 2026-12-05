import { useEffect } from 'react';
import { usePrefersReducedMotion } from '../../utils/aboutMotion';
import { getLenis } from '../nobroker-new/lenisStore';

// One scroll controller for the whole Composi page.
// It builds a list of "stops" (the centred resting places: every step of a pinned section, the centre of each short
// section, the top and bottom of a tall one). A wheel flick moves exactly one stop. When scrolling stops between two
// stops, the page glides to the next stop in the direction of travel. So the gaps between sections never rest on screen.

const SECTION_IDS = [
  'cs-what', 'cs-calm', 'cs-works', 'cs-instruments', 'cs-research',
  'cs-process', 'cs-decisions', 'cs-failed', 'cs-outcome', 'cs-reflection',
];
const IDLE_MS = 140;
const WHEEL_THRESHOLD = 28;
const AT_STOP_PX = 10;

const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const getActiveLenis = () => getLenis() || (typeof window !== 'undefined' ? window.lenis : null);

let externalLockUntil = 0;
let fastUntil = 0;
// True for a moment after a hard flick. Sections use it to shorten their own staged loads.
export const isFastScroll = () => performance.now() < fastUntil;
// A section can ask the controller to hold the page still, for example while a group of instruments is loading.
export const lockScroll = (ms) => {
  externalLockUntil = Math.max(externalLockUntil, performance.now() + ms);
};

let api = null; // set while the controller is mounted

// Smooth move of the scroll box to `targetTop`. Uses Lenis when present so the page keeps one smoothing engine.
export const glideScrollTo = (box, targetTop, onDone, opts = {}) => {
  const durationMs = opts.durationMs ?? 600;
  const easing = opts.easing ?? easeInOutCubic;
  const maxTop = Math.max(0, box.scrollHeight - box.clientHeight);
  const clamped = Math.max(0, Math.min(maxTop, targetTop));
  let finished = false;
  let fallbackTimer = 0;
  let raf = 0;

  const finish = () => {
    if (finished) return;
    finished = true;
    clearTimeout(fallbackTimer);
    cancelAnimationFrame(raf);
    onDone?.();
  };

  if (Math.abs(clamped - box.scrollTop) <= 1) {
    box.scrollTop = clamped;
    finish();
    return () => {};
  }

  const lenis = getActiveLenis();
  if (lenis) {
    fallbackTimer = setTimeout(finish, durationMs + 80);
    lenis.scrollTo(clamped, { duration: durationMs / 1000, easing, immediate: false, lock: true, onComplete: finish });
    return () => {
      finished = true;
      clearTimeout(fallbackTimer);
    };
  }

  const startTop = box.scrollTop;
  const diff = clamped - startTop;
  const t0 = performance.now();
  const step = (now) => {
    if (finished) return;
    const raw = Math.min(1, (now - t0) / durationMs);
    box.scrollTop = startTop + diff * easing(raw);
    if (raw < 1) raf = requestAnimationFrame(step);
    else finish();
  };
  raf = requestAnimationFrame(step);
  return () => {
    finished = true;
    cancelAnimationFrame(raf);
  };
};

// Public helpers used by the pin hook and the contents list.
export const glideTo = (box, y) => (api ? api.glide(y) : glideScrollTo(box, y));
export const goToSection = (id) => (api ? api.goToSection(id) : false);

// Build the list of stops in scrollTop units (the page runs under html { zoom: 0.85 }, so rects are divided by `scale`).
const buildStops = (box) => {
  const sr = box.getBoundingClientRect();
  const scale = sr.height > 0 && box.clientHeight > 0 ? sr.height / box.clientHeight : 1;
  const viewH = box.clientHeight;
  const maxY = Math.max(0, box.scrollHeight - viewH);
  const yOf = (el) => box.scrollTop + (el.getBoundingClientRect().top - sr.top) / scale;
  const hOf = (el) => el.getBoundingClientRect().height / scale;
  const clampY = (y) => Math.max(0, Math.min(maxY, Math.round(y)));
  const stops = [];

  // The hero scrolls freely between its top and its end (its card tilt follows scroll).
  const hero = document.getElementById('cs-header');
  if (hero) {
    const top = yOf(hero);
    const end = clampY(top + hOf(hero) - viewH);
    stops.push({ y: 0, id: 'cs-header', free: end > 8 });
    if (end > 8) stops.push({ y: end, id: 'cs-header', free: false });
  }

  SECTION_IDS.forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    const track = el.querySelector('[data-pin-track="1"]');
    if (track) {
      const count = Number(track.dataset.pinCount) || 1;
      const stage = track.firstElementChild;
      const trackTop = yOf(track);
      const span = Math.max(0, (track.getBoundingClientRect().height - (stage ? stage.getBoundingClientRect().height : 0)) / scale);
      for (let i = 0; i < count; i += 1) {
        stops.push({ y: clampY(trackTop + span * ((i + 0.5) / count)), id, step: i, free: false });
      }
      return;
    }
    const top = yOf(el);
    const h = hOf(el);
    if (h <= viewH * 0.98) {
      stops.push({ y: clampY(top + h / 2 - viewH / 2), id, free: false });
    } else {
      stops.push({ y: clampY(top - 60), id, free: true });
      stops.push({ y: clampY(top + h - viewH), id, free: false });
    }
  });

  // From the start of the reflection to the end of the page, scroll is free (the buttons and the footer sit there).
  const last = stops[stops.length - 1];
  if (last && maxY > last.y + 8) {
    last.free = true;
    stops.push({ y: maxY, id: 'cs-end', free: false });
  }

  stops.sort((a, b) => a.y - b.y);
  const merged = [];
  stops.forEach((s) => {
    const prev = merged[merged.length - 1];
    if (prev && Math.abs(s.y - prev.y) <= 4) {
      prev.free = prev.free || s.free;
      return;
    }
    merged.push(s);
  });
  return merged;
};

export const useCompositionScroller = (rootRef) => {
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const root = rootRef.current;
    const box = root?.closest('.overflow-y-auto');
    if (!box || reduced) return undefined;
    const mq = window.matchMedia('(min-width: 64rem)');
    if (!mq.matches) return undefined;

    let gliding = false;
    let lockUntil = 0;
    let idleTimer = 0;
    let cancel = null;
    let lastY = box.scrollTop;
    let dir = 1;
    let acc = 0;
    let lastWheel = 0;
    let awaySent = false;
    let hardStart = -1e9;

    const locked = () => gliding || performance.now() < lockUntil || performance.now() < externalLockUntil;

    const nearest = (stops, y) => {
      let best = 0;
      for (let i = 1; i < stops.length; i += 1) if (Math.abs(stops[i].y - y) < Math.abs(stops[best].y - y)) best = i;
      return best;
    };

    const settle = () => {
      awaySent = false;
      window.dispatchEvent(new Event('cs-settled'));
    };

    const glide = (y, fast = false) => {
      cancel?.();
      gliding = true;
      awaySent = true;
      window.dispatchEvent(new Event('cs-unsettled'));
      const dist = Math.abs(y - box.scrollTop);
      const ms = fast ? 300 : Math.round(Math.min(900, Math.max(480, 360 + Math.sqrt(dist) * 14)));
      cancel = glideScrollTo(
        box,
        y,
        () => {
          gliding = false;
          lockUntil = performance.now() + 50;
          lastY = box.scrollTop;
          settle();
        },
        { durationMs: ms, easing: easeInOutCubic },
      );
    };

    const idleSnap = () => {
      if (locked()) return;
      const y = box.scrollTop;
      const stops = buildStops(box);
      if (!stops.length) return;
      let pi = -1;
      for (let i = 0; i < stops.length; i += 1) if (stops[i].y <= y + 1) pi = i;
      if (pi === -1) {
        glide(stops[0].y);
        return;
      }
      const prev = stops[pi];
      const next = stops[pi + 1];
      if (!next) {
        if (Math.abs(y - prev.y) <= 2) settle();
        return;
      }
      if (prev.free && y > prev.y + 2) return; // inside a free stretch: let the reader scroll
      const frac = (y - prev.y) / (next.y - prev.y);
      if (frac <= 0.01) {
        settle();
        return;
      }
      const target = dir >= 0 ? (frac > 0.12 ? next : prev) : (frac < 0.88 ? prev : next);
      glide(target.y);
    };

    const onScroll = () => {
      const y = box.scrollTop;
      const dy = y - lastY;
      if (Math.abs(dy) > 0.5) dir = Math.sign(dy);
      lastY = y;
      if (gliding) return;
      clearTimeout(idleTimer);
      idleTimer = setTimeout(idleSnap, IDLE_MS);
      if (!awaySent) {
        const stops = buildStops(box);
        if (stops.length && Math.abs(stops[nearest(stops, y)].y - y) > box.clientHeight * 0.3) {
          awaySent = true;
          window.dispatchEvent(new Event('cs-unsettled'));
        }
      }
    };

    const onWheel = (e) => {
      if (e.ctrlKey || e.metaKey) return;
      if (locked()) {
        if (e.cancelable) e.preventDefault();
        e.stopPropagation();
        return;
      }
      const d = Math.sign(e.deltaY);
      if (!d) return;
      const y = box.scrollTop;
      const stops = buildStops(box);
      if (!stops.length) return;
      const idx = nearest(stops, y);
      if (Math.abs(stops[idx].y - y) > AT_STOP_PX) return; // between stops: native scroll, the idle snap finishes it
      if (d > 0 && stops[idx].free) return; // leaving into a free stretch
      if (d < 0 && idx > 0 && stops[idx - 1].free) return; // entering a free stretch from below
      const t = stops[idx + d];
      if (!t) return;
      const now = performance.now();
      if (now - lastWheel > 220) acc = 0;
      lastWheel = now;
      acc += e.deltaY;
      if (e.cancelable) e.preventDefault();
      e.stopPropagation();
      if (Math.abs(acc) < WHEEL_THRESHOLD) return;
      const hard = Math.abs(acc) >= 150 || now - hardStart < 260;
      if (hard) fastUntil = now + 1200;
      hardStart = now;
      acc = 0;
      dir = d;
      glide(t.y, hard);
    };

    api = {
      glide,
      goToSection: (id) => {
        const stops = buildStops(box);
        const target = stops.find((s) => s.id === id);
        if (!target) return false;
        glide(target.y);
        return true;
      },
    };

    box.addEventListener('scroll', onScroll, { passive: true });
    box.addEventListener('wheel', onWheel, { capture: true, passive: false });
    const initial = setTimeout(() => {
      idleSnap();
      settle();
    }, 700);

    return () => {
      api = null;
      box.removeEventListener('scroll', onScroll);
      box.removeEventListener('wheel', onWheel, { capture: true });
      clearTimeout(idleTimer);
      clearTimeout(initial);
      cancel?.();
    };
  }, [rootRef, reduced]);
};
