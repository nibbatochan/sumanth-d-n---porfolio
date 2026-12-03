import React, { useEffect, useRef } from 'react';
import { AsciiReveal } from 'ascii-reveal';
import { animate } from 'animejs';

const ZOOM = 0.85; // html { zoom } in index.css

// Wraps content in ascii-reveal. It starts hidden and decodes in when `ready` turns true, or (onView) when it scrolls into view.
// rise: the block also slides up from a quarter of the screen below, easing out over 1.3 s.
export const AsciiOn = ({ ready, onView = false, armed = true, rise = false, preset = 'decode', selector, speed = 0.5, className = '', wrapClassName = '', children }) => {
  const outerRef = useRef(null);
  const riseRef = useRef(null);
  const handle = useRef(null);
  const hidden = useRef(null);
  const shown = useRef(false);
  const token = useRef(0);
  // blocks waiting for their turn stay invisible until their own decode starts
  const holdSteps = () => outerRef.current && outerRef.current.querySelectorAll('[data-ao-step]').forEach((el) => { el.style.opacity = '0'; });
  const dist = () => (window.innerHeight * 0.25) / ZOOM;
  const reduce = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    hidden.current = handle.current && handle.current.hide();
    holdSteps();
  }, []);

  const play = async () => {
    // hiding is cosmetic: never let a slow or stalled one hold the reveal back
    await Promise.race([Promise.resolve(hidden.current).catch(() => {}), new Promise((r) => setTimeout(r, 600))]);
    if (!handle.current) return;
    // blocks marked data-ao-step decode one after another (1, then 2), each as a wave from its top edge down
    const steps = outerRef.current ? [...outerRef.current.querySelectorAll('[data-ao-step]')].sort((a, b) => a.dataset.aoStep - b.dataset.aoStep) : [];
    if (!steps.length) {
      handle.current.reveal();
      return;
    }
    const run = ++token.current;
    for (const el of steps) {
      if (token.current !== run) return;
      el.style.opacity = '';
      const r = el.getBoundingClientRect();
      await handle.current.reveal({ within: el, origin: { x: r.left + r.width / 2, y: r.top } });
    }
  };

  useEffect(() => {
    if (ready) play();
  }, [ready]);

  useEffect(() => {
    // armed turns true once the loader is gone, so a card in view at load does not play behind it
    if (!onView || !armed || !outerRef.current) return undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        // wait until most of the block is on screen, so the second half is not decoding below the fold; a block taller than the screen goes once it fills 70% of it
        const seen = entry.intersectionRatio >= 0.85 || (entry.rootBounds && entry.intersectionRect.height >= entry.rootBounds.height * 0.7);
        if (!seen || shown.current) return;
        shown.current = true;
        play();
        if (rise && riseRef.current && !reduce) {
          riseRef.current.style.willChange = 'transform, opacity';
          animate(riseRef.current, {
            opacity: [0, 1],
            y: [dist(), 0],
            duration: 1300,
            ease: 'outCubic',
            onComplete: () => {
              if (riseRef.current) {
                riseRef.current.style.transform = '';
                riseRef.current.style.opacity = '';
                riseRef.current.style.willChange = '';
              }
            }
          });
        } else if (riseRef.current) {
          riseRef.current.style.opacity = '';
          riseRef.current.style.transform = '';
        }
      },
      { threshold: [0, 0.25, 0.5, 0.7, 0.85, 1] }
    );
    // once the card has fully left the screen it is re-armed, so coming back plays it again
    const out = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting || !shown.current) return;
      shown.current = false;
      token.current += 1; // cancels a sequence still running
      if (handle.current) hidden.current = handle.current.hide();
      holdSteps();
      if (rise && riseRef.current) {
        riseRef.current.style.opacity = '0';
        riseRef.current.style.transform = `translateY(${dist()}px)`;
      }
    });
    io.observe(outerRef.current);
    out.observe(outerRef.current);
    return () => {
      io.disconnect();
      out.disconnect();
    };
  }, [onView, armed]);

  const inner = (
    <AsciiReveal ref={handle} as="div" preset={preset} origin="top-left" speed={speed} selector={selector} revealOnMount={false} lazy={false} fallback={false} className={className}>
      {children}
    </AsciiReveal>
  );
  if (!onView) return inner;
  return (
    <div ref={outerRef} className={wrapClassName}>
      <div ref={riseRef} className="h-full" style={rise ? { opacity: 0, transform: `translateY(${(typeof window !== 'undefined' ? window.innerHeight * 0.25 : 200) / ZOOM}px)` } : undefined}>
        {inner}
      </div>
    </div>
  );
};
