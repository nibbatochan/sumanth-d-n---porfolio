import React, { useEffect, useRef, useState } from 'react';
import { aboutCopy } from '../../data/aboutData';
import { Paragraph } from './AboutCopy';
import { PhotoFrame } from './PhotoFrame';
import { InterestsRing } from './InterestsRing';
import { Reveal, SeqContext } from './Reveal';
import { useInView } from '../../utils/aboutMotion';
import { getHomeLenis } from '../../utils/homeLenis';
import './about.css';

export const AboutMe = ({ armed = true, soundEnabled = true, middle = null }) => {
  const gridRef = useRef(null);
  const headRef = useRef(null);
  const gridIn = useInView(gridRef, { threshold: 0.3, armed });
  const headIn = useInView(headRef, { threshold: 0.9, armed });
  const seq = useRef({ t0: 0 });
  const [textGo, setTextGo] = useState(false);
  const [headGo, setHeadGo] = useState(false);
  const [ringGo, setRingGo] = useState(false);
  const [ringDone, setRingDone] = useState(false);

  // The photo lands first, then the words.
  useEffect(() => {
    if (!gridIn) return undefined;
    seq.current.t0 = performance.now();
    const t = setTimeout(() => setTextGo(true), 600);
    return () => clearTimeout(t);
  }, [gridIn]);

  // The header slides down once the tools are in, then the groups swirl up into the ring.
  useEffect(() => {
    if (!headIn) return undefined;
    const wait = seq.current.t0 ? Math.max(0, seq.current.t0 + 3400 - performance.now()) : 0;
    const t1 = setTimeout(() => setHeadGo(true), wait);
    const t2 = setTimeout(() => setRingGo(true), wait + 700);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [headIn]);


  // When the header comes near, bring it to the top and hold the page still until the gallery has finished arriving.
  const locked = useRef(false);
  const spinRef = useRef(null);
  const sentinelRef = useRef(null);
  const roundDone = useRef(false);

  // Once the ring is in place, scrolling on toward the closing text first turns it one full round.
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !armed) return undefined;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || roundDone.current || !ringDoneRef.current) return;
      roundDone.current = true;
      io.disconnect();
      const lenis = getHomeLenis();
      lenis?.stop();
      const release = () => lenis?.start();
      if (spinRef.current) spinRef.current(release); else release();
      setTimeout(release, 4000);
    }, { rootMargin: '0px 0px -20% 0px', threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, [armed]);
  const ringDoneRef = useRef(false);
  ringDoneRef.current = ringDone;
  useEffect(() => {
    const el = headRef.current;
    if (!el || !armed) return undefined;
    let failsafe;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || locked.current) return;
      const lenis = getHomeLenis();
      if (!lenis) return;
      locked.current = true;
      io.disconnect();
      // glide the header to the top, then freeze the page; the glide itself already ignores the wheel
      lenis.scrollTo(el, { offset: -110, duration: 0.9, lock: true, onComplete: () => { if (!ringDoneRef.current) lenis.stop(); } });
      failsafe = setTimeout(() => lenis.start(), 7000);
    }, { rootMargin: '0px 0px -22% 0px', threshold: 0 });
    io.observe(el);
    return () => { io.disconnect(); clearTimeout(failsafe); if (locked.current) getHomeLenis()?.start(); };
  }, [armed]);

  useEffect(() => {
    if (ringDone && locked.current) getHomeLenis()?.start();
  }, [ringDone]);

  return (
    <SeqContext.Provider value={seq.current}>
    <div id="about-me" className="ab space-y-12 scroll-mt-28 relative z-30">
      <div className="font-mono text-lg sm:text-2xl uppercase tracking-widest">
        <span className="inline-flex items-center gap-3 text-zinc-900 dark:text-white font-bold">
          <span className="ab-cur ab-hd"><b className="ab-hd-gt">&gt;</b> about.me</span>
        </span>
      </div>

      <div ref={gridRef} className="grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-14 items-start">
        <Reveal from={40} threshold={0.2} armed={armed} className="md:col-span-5 order-1 md:order-1 max-w-sm w-full mx-auto md:max-w-none">
          <PhotoFrame src="/about/portrait.jpg" />
        </Reveal>
        <div className="md:col-span-7 order-2 md:order-2 space-y-6 text-base sm:text-lg leading-[1.75] text-zinc-700 dark:text-zinc-300">
          <Paragraph sentences={aboutCopy.p1} armed={armed && textGo} soundEnabled={soundEnabled} mark />
          <Paragraph sentences={aboutCopy.p2} armed={armed && textGo} soundEnabled={soundEnabled} mark />
        </div>
      </div>

      {middle}

      <div ref={headRef} className={`ab-rev flex items-center gap-4 sm:gap-6 pt-6 ${headGo ? 'ab-in' : ''}`} style={{ '--ry': '-26px' }} aria-label="Behind the screen">
        <span className="ab-rule" aria-hidden="true"><i>{'// '.repeat(120)}</i></span>
        <h3 className="ab font-mono font-bold uppercase tracking-widest text-sm sm:text-xl text-zinc-900 dark:text-white text-center whitespace-nowrap">
          <span className="ab-cur ab-cur2">Behind the screen</span>
        </h3>
        <span className="ab-rule" aria-hidden="true" data-r="1"><i>{'// '.repeat(120)}</i></span>
      </div>

      <InterestsRing armed={armed} soundEnabled={soundEnabled} play={ringGo} onIntroDone={() => setRingDone(true)} spinRef={spinRef} />
      <div ref={sentinelRef} aria-hidden="true" className="h-px" />

      <div className="space-y-6 w-full text-base sm:text-lg leading-[1.75] text-zinc-700 dark:text-zinc-300">
        <Paragraph sentences={aboutCopy.p3} armed={armed && ringDone} soundEnabled={soundEnabled} mark />
      </div>
    </div>
    </SeqContext.Provider>
  );
};
