import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowSquareOut, CaretRight, DotsThreeVertical, Moon, Sun, X } from '@phosphor-icons/react';
import Lenis from 'lenis';
import { playSound } from '../utils/sound';
import { setLenis, getLenis } from './nobroker-new/lenisStore';
import { Footer } from './Footer';
import { csData } from '../data/composiStoryData';
import { attachScrollSpeed } from './namegenius/scrollSpeed';
import { GridPreloader, StoryHero } from './composi-story/sections';
import { Calm } from './composi-story/Calm';
import { ProcessChapter, DecisionsChapter, FailedChapter } from './composi-story/Finale';
import { OutcomeChapter, ReflectionChapter, ClosingActions } from './composi-story/OutcomeReflection';
import { ResearchChapter } from './composi-story/Research';
import { WorksChapter } from './composi-story/Works';
import { InstrumentsChapter } from './composi-story/Instruments';
import { SoundCtx } from './composi-story/blip';
import { What } from './composi-story/What';
import { useNonPinnedSnap } from './composi-story/composiPin';
import { goToSection } from './composi-story/csScroller';
import './namegenius/namegenius.css';
import './composi-story/composi-story.css';

export const ComposiStoryPage = ({ onBack, soundEnabled, onOpenContact, isDarkMode, setIsDarkMode }) => {
  const root = useRef(null);
  const [active, setActive] = useState('cs-header');
  const [mobileOpen, setMobileOpen] = useState(false);
  const reducedMotion = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [loading, setLoading] = useState(!reducedMotion);
    const toc = csData.toc;

  useNonPinnedSnap(root);

  // Fast scrolling speeds the time-based entrances up (see namegenius/scrollSpeed.js).
  useEffect(() => {
    const box = root.current?.closest('.overflow-y-auto');
    if (!box) return undefined;
    return attachScrollSpeed(box);
  }, []);

  useEffect(() => {
    const wrapper = root.current?.closest('.overflow-y-auto');
    if (wrapper) wrapper.style.overflowX = 'clip';
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!wrapper || reduce) return undefined;
    const lenis = new Lenis({ wrapper, content: root.current, duration: 1.1, easing: (x) => 1 - Math.pow(1 - x, 4), autoRaf: true });
    setLenis(lenis);
    window.lenis = lenis;
    return () => {
      setLenis(null);
      if (window.lenis === lenis) delete window.lenis;
      lenis.destroy();
      if (wrapper) wrapper.style.overflowX = '';
    };
  }, []);

  useEffect(() => {
    const spy = () => {
      for (const item of [...toc].reverse()) {
        const el = document.getElementById(item.id);
        if (el && el.getBoundingClientRect().top <= 260) { setActive(item.id); break; }
      }
    };
    const box = root.current?.closest('.overflow-y-auto') || window;
    box.addEventListener('scroll', spy, { passive: true });
    return () => box.removeEventListener('scroll', spy);
  }, [toc]);

  useEffect(() => {
    const k = (e) => { if (e.key === 'Escape') setMobileOpen(false); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);

  const go = (id) => {
    playSound('pop', soundEnabled);
    setMobileOpen(false);
    if (goToSection(id)) return;
    const el = document.getElementById(id);
    if (!el) return;
    const lenis = getLenis();
    const box = el.closest('.overflow-y-auto');
    if (box) {
      const sr = box.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      const scale = sr.height > 0 && box.clientHeight > 0 ? sr.height / box.clientHeight : 1;
      const targetTop = Math.max(0, box.scrollTop + (r.top - sr.top) / scale - 70 / scale);
      if (lenis) { lenis.scrollTo(targetTop, { duration: 0.7 }); return; }
      box.scrollTo({ top: targetTop, behavior: 'smooth' });
      return;
    }
    if (lenis) lenis.scrollTo(el, { offset: -70 });
  };

  return (
    <div ref={root} className="min-h-screen bg-[#FAF7F2] dark:bg-[#151517] text-zinc-900 dark:text-zinc-100 selection:bg-orange-500 selection:text-white antialiased relative font-sans transition-colors duration-300">
      {loading && <GridPreloader onDone={() => setLoading(false)} />}
      <nav className="fixed top-0 inset-x-0 z-50 bg-[#FAF7F2]/90 dark:bg-[#151517]/90 backdrop-blur-xl border-b border-zinc-200/90 dark:border-zinc-800 px-3 sm:px-6 xl:px-0 py-2.5 sm:py-3">
        <div className="max-w-[1240px] w-full mx-auto flex items-center justify-between gap-2 sm:gap-4">
          <button onClick={() => { playSound('pop', soundEnabled); onBack ? onBack() : (window.location.hash = ''); }} title="Back to Portfolio" className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-full bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-xs font-bold text-zinc-900 dark:text-white border border-zinc-200 dark:border-zinc-700 transition-all hover:scale-105 active:scale-95 shrink-0">
            <ArrowLeft size={14} weight="bold" /><span className="hidden sm:inline">Back to Portfolio</span><span className="sm:hidden">Back</span>
          </button>
          <div className="flex xl:hidden items-center min-w-0">
            <button onClick={() => setMobileOpen((v) => !v)} aria-label="Jump to section" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border bg-zinc-100/90 dark:bg-zinc-800/90 text-zinc-800 dark:text-zinc-200 border-zinc-200 dark:border-zinc-700">
              <span className="truncate max-w-[140px]">{toc.find((t) => t.id === active)?.label || 'Sections'}</span>
              {mobileOpen ? <X size={14} weight="bold" className="text-orange-500" /> : <DotsThreeVertical size={16} weight="bold" className="text-orange-500" />}
            </button>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button onClick={() => { setIsDarkMode && setIsDarkMode(!isDarkMode); playSound('toggle', !isDarkMode); }} aria-label={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'} className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-all hover:scale-105 active:scale-95">
              {isDarkMode ? <Sun size={15} weight="bold" className="text-amber-400" /> : <Moon size={15} weight="bold" className="text-zinc-800" />}
            </button>
            <a href={csData.liveUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 font-bold text-xs shadow-sm hover:scale-105 active:scale-95 transition-all">
              <span className="hidden sm:inline">Open live app</span><span className="sm:hidden">Live</span><ArrowSquareOut size={14} weight="bold" />
            </a>
          </div>
        </div>
        {mobileOpen && (
          <div className="xl:hidden mt-2.5 max-w-[1240px] mx-auto bg-white/95 dark:bg-[#1D1D20]/95 backdrop-blur-2xl border border-zinc-200 dark:border-zinc-800 rounded-2xl p-3 shadow-2xl space-y-1">
            {toc.map((n) => (
              <button key={n.id} onClick={() => go(n.id)} className={`w-full px-3 py-2.5 rounded-xl text-left text-xs font-medium flex items-center gap-2.5 ${active === n.id ? 'bg-orange-500/10 text-orange-600 dark:text-orange-400 font-bold' : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'}`}>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-200/70 dark:bg-zinc-800 text-zinc-500">{n.kicker}</span>{n.label}
              </button>
            ))}
          </div>
        )}
      </nav>

      <StoryHero go={!loading} />

      <div className="max-w-[1240px] w-full mx-auto px-4 sm:px-6 xl:px-0 relative z-20">
        <div className="xl:grid xl:grid-cols-[240px_1fr] xl:gap-10 relative">
          <aside className="hidden xl:block h-full">
            <div className="sticky top-28 space-y-6 pb-10">
              <nav className="space-y-1.5" aria-label="Table of Contents">
                <span className="text-xs font-mono uppercase tracking-widest text-zinc-400 dark:text-zinc-500 font-bold block mb-3">Case Study</span>
                <div className="space-y-1">
                  {toc.map((item) => {
                    const on = active === item.id;
                    return (
                      <button key={item.id} onClick={() => go(item.id)} className={`w-full text-left flex items-start gap-2.5 px-2.5 py-1.5 rounded-lg text-xs transition-colors ${on ? 'text-zinc-900 dark:text-white font-bold bg-zinc-100/80 dark:bg-zinc-800/60' : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300 font-medium hover:bg-zinc-50 dark:hover:bg-zinc-900/40'}`}>
                        <span className={`w-1.5 h-1.5 rounded-full transition-all shrink-0 mt-1.5 ${on ? 'bg-orange-500 scale-125' : 'bg-transparent'}`} />
                        <span className="font-mono text-[11px] text-zinc-400 shrink-0 mt-0.5">{item.kicker}</span>
                        <span className="leading-snug">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </nav>
            </div>
          </aside>
          <main className="cs-main max-w-4xl w-full mx-auto xl:mx-0 relative z-20">
            <SoundCtx.Provider value={!!soundEnabled}>
              <What />
              <Calm soundEnabled={soundEnabled} />
              <WorksChapter />
              <InstrumentsChapter />
              <ResearchChapter />
              <ProcessChapter />
              <DecisionsChapter />
              <FailedChapter />
              <OutcomeChapter />
              <ReflectionChapter />
              <ClosingActions onBack={onBack} />
            </SoundCtx.Provider>
          </main>
        </div>
      </div>
      <Footer fadeFrom="from-[#FAF7F2]" solidLinks soundEnabled={soundEnabled} onOpenContact={onOpenContact} className="-mt-[168px] sm:-mt-[176px]" />
    </div>
  );
};
