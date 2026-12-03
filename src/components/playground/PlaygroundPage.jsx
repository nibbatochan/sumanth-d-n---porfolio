import React, { useEffect } from 'react';
import { 
  ArrowLeft, 
  ArrowSquareOut, 
  ArrowUpRight,
  Flask, 
  Sun,
  Moon,
  SpeakerHigh,
  SpeakerSlash
} from '@phosphor-icons/react';
import { playSound } from '../../utils/sound';
import { GlobalAsciiBackground } from '../GlobalAsciiBackground';
import { Footer } from '../Footer';

export const PlaygroundPage = ({ 
  onBack, 
  soundEnabled, 
  setSoundEnabled, 
  isDarkMode, 
  setIsDarkMode, 
  onOpenContact
}) => {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const toggleTheme = () => {
    const next = !isDarkMode;
    setIsDarkMode(next);
    playSound('pop', soundEnabled);
  };

  return (
    <div className="min-h-screen bg-[#F5F5F7] dark:bg-[#0C0C0E] text-zinc-900 dark:text-zinc-100 font-sans selection:bg-orange-500 selection:text-white transition-colors duration-300 relative overflow-x-hidden">
      
      {/* Ambient Canvas Spotlight with fullPage={true} so '+' grid hover is active across the entire page */}
      <GlobalAsciiBackground isDarkMode={isDarkMode} fullPage={true} />

      {/* Top Floating Navigation Bar */}
      <header className="sticky top-0 left-0 right-0 z-50 px-4 sm:px-8 py-3.5 bg-white/85 dark:bg-[#0C0C0E]/85 backdrop-blur-md border-b border-zinc-200/80 dark:border-zinc-800/80 transition-all">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          
          {/* Back to Home CTA */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                playSound('pop', soundEnabled);
                onBack();
              }}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-xs font-bold text-zinc-800 dark:text-zinc-200 transition-all group"
            >
              <ArrowLeft size={14} weight="bold" className="group-hover:-translate-x-0.5 transition-transform" />
              <span>Back to Portfolio</span>
            </button>

            <span className="hidden sm:inline-block text-zinc-300 dark:text-zinc-700">/</span>

            <div className="flex items-center gap-2">
              <Flask size={14} weight="bold" className="text-orange-500" />
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                AI Playground
              </span>
            </div>
          </div>

          {/* Right Action Icons */}
          <div className="flex items-center gap-2.5">
            {/* Theme Toggle */}
            <button 
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="w-9 h-9 rounded-full bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 flex items-center justify-center text-zinc-800 dark:text-zinc-200 transition-colors"
            >
              {isDarkMode ? <Sun size={15} weight="bold" className="text-amber-400" /> : <Moon size={15} weight="bold" className="text-zinc-700" />}
            </button>

            {/* Audio Toggle */}
            {setSoundEnabled && (
              <button 
                onClick={() => {
                  const next = !soundEnabled;
                  setSoundEnabled(next);
                  playSound('toggle', next);
                }}
                aria-label="Toggle audio"
                className="w-9 h-9 rounded-full bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 flex items-center justify-center text-zinc-800 dark:text-zinc-200 transition-colors"
              >
                {soundEnabled ? <SpeakerHigh size={15} weight="bold" className="text-orange-500" /> : <SpeakerSlash size={15} weight="bold" className="text-zinc-400" />}
              </button>
            )}

            {/* Contact Modal CTA */}
            <button
              onClick={() => {
                playSound('success', soundEnabled);
                onOpenContact();
              }}
              className="bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:bg-black dark:hover:bg-zinc-100 px-4 py-2 rounded-full text-xs font-bold shadow-sm transition-all"
            >
              Collaborate
            </button>
          </div>

        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10 relative z-20">
        
        {/* Intro Section - Simple, human & personal */}
        <div className="space-y-3 max-w-2xl">
          <div className="inline-flex items-center gap-3 font-mono text-lg sm:text-2xl uppercase tracking-widest text-zinc-900 dark:text-white font-bold mb-2">
            <span className="ab-cur ab-hd"><b className="ab-hd-gt">&gt;</b> ai playground</span>
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-zinc-900 dark:text-white leading-[1.12]">
            Personal AI experiences.
          </h1>

          <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed font-normal">
            A small collection of side projects, prototypes, and micro-tools I've built to explore what working with AI feels like. All live and usable—feel free to try them out.
          </p>
        </div>

        {/* 3-Column Grid: Three Cards per Row on the Same Line */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          
          {/* Card 1: Composi */}
          <article className="relative bg-white dark:bg-[#121215] rounded-3xl border border-zinc-200/90 dark:border-zinc-800/90 shadow-2xs overflow-hidden flex flex-col justify-between hover:shadow-xl hover:border-orange-500/40 hover:-translate-y-1.5 transition-all duration-300 group">
            
            {/* Subtle Ambient Bottom Gradient on Card Hover */}
            <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-orange-500/[0.08] via-orange-500/[0.02] to-transparent pointer-events-none rounded-b-3xl -z-10" />

            {/* Soft ASCII Grid Texture on Card Hover */}
            <div className="absolute bottom-0 left-0 right-0 h-32 overflow-hidden pointer-events-none select-none font-mono text-[9px] leading-[13px] text-orange-400 opacity-[0.03] dark:opacity-[0.05] group-hover:opacity-[0.14] transition-opacity duration-300 -z-10 [mask-image:linear-gradient(to_top,black_30%,transparent_100%)] p-4 break-all">
              {'+ ~ · * % @ 8 S 0 # X + ~ · * % @ 8 S 0 # X + ~ · * % @ 8 S 0 # X ' +
               '+ ~ · * % @ 8 S 0 # X + ~ · * % @ 8 S 0 # X + ~ · * % @ 8 S 0 # X ' +
               '+ ~ · * % @ 8 S 0 # X + ~ · * % @ 8 S 0 # X + ~ · * % @ 8 S 0 # X '}
            </div>

            {/* Simple Image Thumbnail */}
            <a 
              href="https://composi.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => playSound('pop', soundEnabled)}
              className="relative aspect-16/10 overflow-hidden bg-zinc-100 dark:bg-zinc-900 border-b border-zinc-200/80 dark:border-zinc-800/80 block"
            >
              <img 
                src="/composi-thumbnail.png" 
                alt="Composi looping music maker application thumbnail"
                className="w-full h-full object-cover object-top group-hover:scale-102 transition-transform duration-300"
                loading="lazy"
              />
            </a>

            {/* Content Space: Composi */}
            <div className="p-6 flex-1 flex flex-col justify-between space-y-5 relative z-10">
              <div className="space-y-1.5">
                <h2 className="text-xl font-black text-zinc-900 dark:text-white tracking-tight">
                  Composi
                </h2>
                <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed font-normal">
                  A looping music maker. Draw notes on a grid, layer sound worlds like lo-fi, raga, jazz and synthwave, and chain phases into a song.
                </p>
              </div>

              {/* Circular Action Button */}
              <div className="pt-2 flex items-center justify-end">
                <a
                  href="https://composi.vercel.app"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Launch Composi"
                  title="Launch Live App"
                  onClick={() => playSound('success', soundEnabled)}
                  className="w-10 h-10 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:bg-orange-500 dark:hover:bg-orange-500 hover:text-white dark:hover:text-white shadow-sm flex items-center justify-center transition-all duration-200 hover:scale-108 active:scale-95 group/btn"
                >
                  <ArrowUpRight size={17} weight="bold" className="transition-transform group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" />
                </a>
              </div>
            </div>

          </article>

          {/* Card 2: Flowsy */}
          <article className="relative bg-white dark:bg-[#121215] rounded-3xl border border-zinc-200/90 dark:border-zinc-800/90 shadow-2xs overflow-hidden flex flex-col justify-between hover:shadow-xl hover:border-orange-500/40 hover:-translate-y-1.5 transition-all duration-300 group">
            
            {/* Subtle Ambient Bottom Gradient on Card Hover */}
            <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-orange-500/[0.08] via-orange-500/[0.02] to-transparent pointer-events-none rounded-b-3xl -z-10" />

            {/* Soft ASCII Grid Texture on Card Hover */}
            <div className="absolute bottom-0 left-0 right-0 h-32 overflow-hidden pointer-events-none select-none font-mono text-[9px] leading-[13px] text-orange-400 opacity-[0.03] dark:opacity-[0.05] group-hover:opacity-[0.14] transition-opacity duration-300 -z-10 [mask-image:linear-gradient(to_top,black_30%,transparent_100%)] p-4 break-all">
              {'+ ~ · * % @ 8 S 0 # X + ~ · * % @ 8 S 0 # X + ~ · * % @ 8 S 0 # X ' +
               '+ ~ · * % @ 8 S 0 # X + ~ · * % @ 8 S 0 # X + ~ · * % @ 8 S 0 # X ' +
               '+ ~ · * % @ 8 S 0 # X + ~ · * % @ 8 S 0 # X + ~ · * % @ 8 S 0 # X '}
            </div>

            {/* Simple Image Thumbnail */}
            <a 
              href="https://talkflow-mvp.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => playSound('pop', soundEnabled)}
              className="relative aspect-16/10 overflow-hidden bg-zinc-100 dark:bg-zinc-900 border-b border-zinc-200/80 dark:border-zinc-800/80 block"
            >
              <img 
                src="/flowsy-thumbnail.png" 
                alt="Flowsy conversational AI application thumbnail"
                className="w-full h-full object-cover object-top group-hover:scale-102 transition-transform duration-300"
                loading="lazy"
              />
            </a>

            {/* Content Space: Flowsy */}
            <div className="p-6 flex-1 flex flex-col justify-between space-y-5 relative z-10">
              <div className="space-y-1.5">
                <h2 className="text-xl font-black text-zinc-900 dark:text-white tracking-tight">
                  Flowsy
                </h2>
                <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed font-normal">
                  Make better small talk with real-time scenarios and get better at it.
                </p>
              </div>

              {/* Circular Action Button */}
              <div className="pt-2 flex items-center justify-end">
                <a
                  href="https://talkflow-mvp.vercel.app"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Launch Flowsy"
                  title="Launch Live App"
                  onClick={() => playSound('success', soundEnabled)}
                  className="w-10 h-10 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:bg-orange-500 dark:hover:bg-orange-500 hover:text-white dark:hover:text-white shadow-sm flex items-center justify-center transition-all duration-200 hover:scale-108 active:scale-95 group/btn"
                >
                  <ArrowUpRight size={17} weight="bold" className="transition-transform group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" />
                </a>
              </div>
            </div>

          </article>

          {/* Card 3: NameGenius */}
          <article className="relative bg-white dark:bg-[#121215] rounded-3xl border border-zinc-200/90 dark:border-zinc-800/90 shadow-2xs overflow-hidden flex flex-col justify-between hover:shadow-xl hover:border-orange-500/40 hover:-translate-y-1.5 transition-all duration-300 group">
            
            {/* Subtle Ambient Bottom Gradient on Card Hover */}
            <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-orange-500/[0.08] via-orange-500/[0.02] to-transparent pointer-events-none rounded-b-3xl -z-10" />

            {/* Soft ASCII Grid Texture on Card Hover */}
            <div className="absolute bottom-0 left-0 right-0 h-32 overflow-hidden pointer-events-none select-none font-mono text-[9px] leading-[13px] text-orange-400 opacity-[0.03] dark:opacity-[0.05] group-hover:opacity-[0.14] transition-opacity duration-300 -z-10 [mask-image:linear-gradient(to_top,black_30%,transparent_100%)] p-4 break-all">
              {'+ ~ · * % @ 8 S 0 # X + ~ · * % @ 8 S 0 # X + ~ · * % @ 8 S 0 # X ' +
               '+ ~ · * % @ 8 S 0 # X + ~ · * % @ 8 S 0 # X + ~ · * % @ 8 S 0 # X ' +
               '+ ~ · * % @ 8 S 0 # X + ~ · * % @ 8 S 0 # X + ~ · * % @ 8 S 0 # X '}
            </div>

            {/* Simple Image Thumbnail */}
            <a 
              href="https://namegenius-lilac.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => playSound('pop', soundEnabled)}
              className="relative aspect-16/10 overflow-hidden bg-zinc-100 dark:bg-zinc-900 border-b border-zinc-200/80 dark:border-zinc-800/80 block"
            >
              <img 
                src="/namegenius-thumbnail.png" 
                alt="NameGenius domain generator application thumbnail"
                className="w-full h-full object-cover object-top group-hover:scale-102 transition-transform duration-300"
                loading="lazy"
              />
            </a>

            {/* Content Space: Name Genius */}
            <div className="p-6 flex-1 flex flex-col justify-between space-y-5 relative z-10">
              <div className="space-y-1.5">
                <h2 className="text-xl font-black text-zinc-900 dark:text-white tracking-tight">
                  NameGenius
                </h2>
                <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed font-normal">
                  Brand names that you can actually own. That sound memorable and has a proper brand archetype behind it. Check the availability of the domains.
                </p>
              </div>

              {/* Circular Action Button */}
              <div className="pt-2 flex items-center justify-end">
                <a
                  href="https://namegenius-lilac.vercel.app"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Launch NameGenius"
                  title="Launch Live App"
                  onClick={() => playSound('success', soundEnabled)}
                  className="w-10 h-10 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:bg-orange-500 dark:hover:bg-orange-500 hover:text-white dark:hover:text-white shadow-sm flex items-center justify-center transition-all duration-200 hover:scale-108 active:scale-95 group/btn"
                >
                  <ArrowUpRight size={17} weight="bold" className="transition-transform group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" />
                </a>
              </div>
            </div>

          </article>

        </div>

      </main>

      {/* Footer */}
      <Footer 
        soundEnabled={soundEnabled}
        onOpenContact={onOpenContact}
      />

    </div>
  );
};
