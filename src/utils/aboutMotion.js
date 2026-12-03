import { useEffect, useState } from 'react';

// anime.js names for the two curves the plan allows: strong ease-out, and ease-in-out for movement
export const EASE_OUT = 'outExpo';
export const EASE_MOVE = 'inOutQuart';

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const usePrefersReducedMotion = () => {
  const [reduced, setReduced] = useState(prefersReducedMotion);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return reduced;
};

// True once the element scrolls into view. armed=false waits for the loader.
export const useInView = (ref, { threshold = 0.25, once = true, armed = true } = {}) => {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || !armed) return undefined;
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setInView(true);
        if (once) io.disconnect();
      } else if (!once) {
        setInView(false);
      }
    }, { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, threshold, once, armed]);
  return inView;
};

// Types lines out one character at a time, with a short pause between lines.
export const useTypedLines = (lines, active, ms = 70) => {
  const reduced = usePrefersReducedMotion();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!active) { setN(0); return undefined; }
    if (reduced) { setN(9999); return undefined; }
    let i = 0;
    const total = lines.join('').length + lines.length * 6 + 4;
    const t = setInterval(() => {
      i += 1;
      setN(i);
      if (i >= total) clearInterval(t);
    }, ms);
    return () => clearInterval(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, reduced, ms]);
  let left = n;
  return lines.map((line) => {
    const take = Math.min(line.length, Math.max(0, left));
    left -= line.length + 6;
    return line.slice(0, take);
  });
};
