import { useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from '../../utils/aboutMotion';
import { glideTo, useCompositionScroller } from './csScroller';

// All snapping now lives in csScroller.js (one controller for the page). This file only measures a pinned track
// and reports which step is showing, how far through the track we are, and when the stage has come to rest (`settled`).

export const suppressSnap = () => {}; // kept so older callers still work: the controller handles every move itself
export const useNonPinnedSnap = useCompositionScroller;

export const usePinCentered = (count, per, compact = false) => {
  const reduced = usePrefersReducedMotion();
  const [wide, setWide] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(min-width: 64rem)').matches,
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 64rem)');
    const on = () => setWide(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  const pinned = wide && !reduced;
  const track = useRef(null);
  const stage = useRef(null);
  const [now, setNow] = useState(pinned ? -1 : count - 1);
  const [p, setP] = useState(pinned ? 0 : 1);
  const [settled, setSettled] = useState(!pinned);
  const last = useRef([-2, -1]);

  useEffect(() => {
    if (!pinned) {
      setNow(count - 1);
      setP(1);
      setSettled(true);
      return undefined;
    }

    const box = track.current?.closest('.overflow-y-auto');
    if (!box) return undefined;
    setSettled(false);

    let raf = 0;

    const measure = () => {
      if (!track.current || !stage.current) return null;
      const sr = box.getBoundingClientRect();
      const r = track.current.getBoundingClientRect();
      const sh = stage.current.getBoundingClientRect().height;
      const scale = sr.height > 0 && box.clientHeight > 0 ? sr.height / box.clientHeight : 1;
      const span = Math.max(1, r.height - sh);
      const scrolled = sr.top - r.top;
      const pp = Math.min(1, Math.max(0, scrolled / span));
      const centered = r.top <= sr.top + 4 && r.bottom >= sr.bottom - 4;
      const idx = r.top > sr.top + sr.height * 0.25 ? -1 : Math.min(count - 1, Math.floor(pp * count));
      return { sr, r, scale, span, pp, centered, idx };
    };

    const run = () => {
      raf = 0;
      const m = measure();
      if (!m) return;
      if (m.idx !== last.current[0]) {
        last.current[0] = m.idx;
        setNow(m.idx);
      }
      if (Math.abs(m.pp - last.current[1]) > 0.006) {
        last.current[1] = m.pp;
        setP(m.pp);
      }
    };
    const tick = () => {
      if (!raf) raf = requestAnimationFrame(run);
    };

    const onSettled = () => {
      const m = measure();
      if (m && m.centered) setSettled(true);
    };
    const onUnsettled = () => setSettled(false);

    box.addEventListener('scroll', tick, { passive: true });
    window.addEventListener('resize', tick);
    window.addEventListener('cs-settled', onSettled);
    window.addEventListener('cs-unsettled', onUnsettled);
    run();

    return () => {
      box.removeEventListener('scroll', tick);
      window.removeEventListener('resize', tick);
      window.removeEventListener('cs-settled', onSettled);
      window.removeEventListener('cs-unsettled', onUnsettled);
      cancelAnimationFrame(raf);
    };
  }, [pinned, count]);

  // Jump to the centre of step i (used by the dots and tabs in each section).
  const jump = (i) => {
    if (!pinned || !track.current || !stage.current) return;
    const box = track.current.closest('.overflow-y-auto');
    if (!box) return;
    const sr = box.getBoundingClientRect();
    const r = track.current.getBoundingClientRect();
    const sh = stage.current.getBoundingClientRect().height;
    const scale = sr.height > 0 && box.clientHeight > 0 ? sr.height / box.clientHeight : 1;
    const trackTop = box.scrollTop + (r.top - sr.top) / scale;
    const span = Math.max(0, (r.height - sh) / scale);
    const k = Math.min(count - 1, Math.max(0, i));
    glideTo(box, trackTop + span * ((k + 0.5) / count));
  };

  const trackProps = {
    ref: track,
    'data-pin-track': pinned ? '1' : undefined,
    'data-pin-count': pinned ? count : undefined,
    style: pinned ? { height: `calc(100vh / 0.85 + ${count * per}vh)` } : undefined,
  };

  const stageProps = {
    ref: stage,
    className: pinned ? 'sticky top-0 flex flex-col justify-center' : 'space-y-5',
    style: pinned ? { height: 'calc(100vh / 0.85)' } : undefined,
  };

  return { pinned, now, p, trackProps, stageProps, jump, settled };
};
