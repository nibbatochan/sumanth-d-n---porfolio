import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowSquareOut, CaretRight, DotsThreeVertical, Moon, Sun, X } from '@phosphor-icons/react';
import Lenis from 'lenis';
import { playSound } from '../utils/sound';
import { splitWords, animateHeaderLoad } from '../utils/motion';
import { setLenis, getLenis } from './nobroker-new/lenisStore';
import { Footer } from './Footer';
import { ngData } from '../data/namegeniusData';
import { AsciiField } from './namegenius/AsciiField';
import { SpriteCanvas, catWith } from './namegenius/motion';
import { usePrefersReducedMotion } from '../utils/aboutMotion';
import { attachScrollSpeed } from './namegenius/scrollSpeed';
import { OverviewBody, Preloader, PRELOAD_MS, Product, GameDesign, Path, Tools, Learned } from './namegenius/sections';
import './namegenius/namegenius.css';

const Header = ({ lead = 0 }) => {
  const ref = useRef(null);
  const h = ngData.hero;
  const reduced = usePrefersReducedMotion();
  useEffect(() => {
    let anim = null;
    // Under the preloader, the header entrance waits until the screen starts to lift.
    const t = setTimeout(() => { anim = animateHeaderLoad(ref.current); }, lead);
    return () => { clearTimeout(t); if (anim && anim.kill) anim.kill(); };
  }, [lead]);
  return (
    <header ref={ref} id="ng-header" className="relative isolate pt-8 pb-0 border-b border-zinc-200 dark:border-zinc-800 space-y-6">
      {/* faint ASCII field on the right of the hero; it fades to nothing toward the text */}
      <div aria-hidden="true" className="hidden md:block absolute -z-10 top-0 right-[-40px] w-[58%] h-[78%] pointer-events-none text-zinc-500 dark:text-zinc-400" style={{ opacity: 0.22, WebkitMaskImage: 'radial-gradient(ellipse at 80% 40%, #000 20%, transparent 70%)', maskImage: 'radial-gradient(ellipse at 80% 40%, #000 20%, transparent 70%)' }}>
        <AsciiField cell={14} reduced={reduced} />
      </div>
      <div className="header-kicker flex flex-wrap items-center gap-2 will-change-transform">
        <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-widest text-orange-600 dark:text-orange-400 font-bold">
          <CaretRight size={14} weight="bold" /><span>{h.kicker}</span>
        </div>
        <span className="hidden sm:inline text-zinc-300 dark:text-zinc-700 font-mono">/</span>
        <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400">{h.sub}</span>
      </div>
      <div className="max-w-4xl space-y-4 pt-2">
        <div className="header-logo will-change-transform">
          <img src="/namegenius/logos/ng-logo-white.png" alt="NameGenius logo" className="hidden dark:block h-9 sm:h-11 w-auto" />
          <img src="/namegenius/logos/ng-logo-black.png" alt="NameGenius logo" className="block dark:hidden h-9 sm:h-11 w-auto" />
        </div>
        <h1 className="text-4xl sm:text-6xl md:text-7xl font-bold tracking-tight leading-[1.12]">
          <span className="block text-zinc-900 dark:text-white mb-1 pb-0.5">{splitWords(h.line1, 'header-title-word text-zinc-900 dark:text-white')}</span>
          <span className="block text-orange-600 dark:text-orange-500 pb-1">{splitWords(h.line2, 'header-title-word text-orange-600 dark:text-orange-500')}</span>
        </h1>
        <div className="relative">
          <div aria-hidden="true" className="hidden md:block absolute right-6 -top-[118px] pointer-events-none">
            <SpriteCanvas draw={catWith('sunglasses', false)} w={56} h={60} scale={2} />
          </div>
        </div>
        <p className="header-desc text-base sm:text-lg md:text-xl text-zinc-600 dark:text-zinc-300 leading-relaxed will-change-transform">{h.line}</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 py-5 border-t border-zinc-200 dark:border-zinc-800">
          {h.meta.map(([k, v, s]) => (
            <div key={k} className="header-meta-col flex flex-col space-y-1 will-change-transform">
              <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 dark:text-zinc-500 font-semibold">{k}</span>
              <p className="text-sm font-bold text-zinc-900 dark:text-white leading-tight">{v}</p>
              {s && <span className="text-xs text-zinc-500 dark:text-zinc-400 leading-snug">{s}</span>}
            </div>
          ))}
          <div className="header-meta-col col-span-2 sm:col-span-1 flex flex-col space-y-1 will-change-transform">
            <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 dark:text-zinc-500 font-semibold">Visit live site</span>
            <a href={ngData.liveUrl} target="_blank" rel="noopener noreferrer" className="ng-cta self-start whitespace-nowrap">Open the live app <ArrowSquareOut size={13} weight="bold" /></a>
          </div>
        </div>
      </div>
    </header>
  );
};

export const NameGeniusCasePage = ({ onBack, soundEnabled, onOpenContact, isDarkMode, setIsDarkMode }) => {
  const root = useRef(null);
  const [active, setActive] = useState('ng-header');
  const [mobileOpen, setMobileOpen] = useState(false);
  const reducedMotion = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [loading, setLoading] = useState(!reducedMotion);
  const lead = reducedMotion ? 0 : PRELOAD_MS;
  const toc = ngData.toc;

  // Fast scrolling speeds the time-based entrances up (see namegenius/scrollSpeed.js).
  useEffect(() => {
    const box = root.current?.closest('.overflow-y-auto');
    if (!box) return undefined;
    return attachScrollSpeed(box);
  }, []);

  useEffect(() => {
    const wrapper = root.current?.closest('.overflow-y-auto');
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!wrapper || reduce) return undefined;
    const lenis = new Lenis({ wrapper, content: root.current, duration: 1.1, easing: (x) => 1 - Math.pow(1 - x, 4), autoRaf: true });
    setLenis(lenis);
    return () => { setLenis(null); lenis.destroy(); };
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
    const el = document.getElementById(id);
    if (!el) return;
    const lenis = getLenis();
    if (lenis) { lenis.scrollTo(el, { offset: -70 }); return; }
    const box = el.closest('.overflow-y-auto');
    if (box) box.scrollTo({ top: Math.max(0, box.scrollTop + el.getBoundingClientRect().top - box.getBoundingClientRect().top - 70), behavior: 'smooth' });
  };

  return (
    <div ref={root} className="min-h-screen bg-[#FAF7F2] dark:bg-[#151517] text-zinc-900 dark:text-zinc-100 selection:bg-orange-500 selection:text-white antialiased relative font-sans transition-colors duration-300">
      {loading && <Preloader onDone={() => setLoading(false)} />}
      <div className="h-[58px] sm:h-[66px]" aria-hidden="true" />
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
            <a href={ngData.liveUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 font-bold text-xs shadow-sm hover:scale-105 active:scale-95 transition-all">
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

      <div className="max-w-[1240px] w-full mx-auto px-4 sm:px-6 xl:px-0 relative z-20 pt-4">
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
          <main className="max-w-4xl w-full relative z-20">
            <Header lead={lead} />
            <OverviewBody lead={lead} />
            <Product />
            <GameDesign />
            <Path />
            <Tools />
            <Learned onBack={onBack} />
          </main>
        </div>
      </div>
      <Footer fadeFrom="from-[#FAF7F2]" solidLinks soundEnabled={soundEnabled} onOpenContact={onOpenContact} className="-mt-[168px] sm:-mt-[176px]" />
    </div>
  );
};
