import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowSquareOut, Moon, Sun } from '@phosphor-icons/react';
import Lenis from 'lenis';
import { playSound } from '../utils/sound';
import { setLenis } from './nobroker-new/lenisStore';
import { ngData } from '../data/namegeniusData';
import { CatRun, CatShot, ScrollerCtx } from './namegenius/motion';
import { NgBuild, NgEnd, NgFlow, NgGame, NgHero, NgLearned, NgProblem } from './namegenius/sections';

export const NameGeniusCasePage = ({ onBack, soundEnabled, isDarkMode, setIsDarkMode }) => {
  const root = useRef(null);
  const scroller = useRef(null);
  const [shot, setShot] = useState(false);
  const onHit = useCallback(() => setShot(true), []);

  // The scroller is the fixed overlay App.jsx puts this page in. Set it before children read it.
  useLayoutEffect(() => { scroller.current = root.current?.closest('.overflow-y-auto') || null; }, []);

  useEffect(() => {
    const wrapper = scroller.current;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!wrapper || reduce) return undefined;
    const lenis = new Lenis({ wrapper, content: root.current, duration: 1.1, easing: (x) => 1 - Math.pow(1 - x, 4), autoRaf: true });
    setLenis(lenis);
    return () => { setLenis(null); lenis.destroy(); };
  }, []);

  return (
    <ScrollerCtx.Provider value={scroller}>
      <div ref={root} className="relative min-h-screen text-zinc-900 dark:text-white">
        <header className="sticky top-0 z-40 backdrop-blur-md bg-[#F5F5F7]/80 dark:bg-[#0C0C0E]/80 border-b border-zinc-200 dark:border-zinc-800">
          <div className="max-w-6xl mx-auto px-4 sm:px-8 h-14 flex items-center justify-between font-mono text-xs sm:text-sm">
            <button type="button" onClick={() => { playSound('pop', soundEnabled); onBack(); }} className="inline-flex items-center gap-2 hover:text-orange-600 transition-colors" aria-label="Back to work">
              <ArrowLeft weight="bold" /> back
            </button>
            <span className="uppercase tracking-widest text-zinc-500">namegenius</span>
            <div className="flex items-center gap-3">
              <a href={ngData.liveUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 hover:text-orange-600 transition-colors">live <ArrowSquareOut /></a>
              <button type="button" onClick={() => setIsDarkMode(!isDarkMode)} aria-label="Toggle theme" className="p-1.5 hover:text-orange-600 transition-colors">
                {isDarkMode ? <Sun weight="bold" /> : <Moon weight="bold" />}
              </button>
            </div>
          </div>
        </header>
        <main className="max-w-6xl mx-auto px-4 sm:px-8">
          <NgHero soundEnabled={soundEnabled} />
          <CatRun />
          <NgProblem dark={isDarkMode} />
          <NgFlow dark={isDarkMode} />
          <NgGame dark={isDarkMode} />
          <CatShot onHit={onHit} soundEnabled={soundEnabled} />
          <NgBuild dark={isDarkMode} go={shot} />
          <NgLearned dark={isDarkMode} />
          <NgEnd onBack={onBack} />
        </main>
      </div>
    </ScrollerCtx.Provider>
  );
};
