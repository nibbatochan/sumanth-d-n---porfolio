import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { CaretRight, ArrowRight } from '@phosphor-icons/react';
import { playSound } from '../../utils/sound';

// a faint film grain, drawn once as an SVG noise tile
const GRAIN = "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

export const InterviewDeductions = ({ soundEnabled, onSelectSolvedPillar }) => {
  const scrollSectionRef = useRef(null);
  const stickyRef = useRef(null);
  const trackRef = useRef(null);

  // The solved cards slide sideways while the section scrolls past, then the page carries on normally
  useEffect(() => {
    const section = scrollSectionRef.current;
    const sticky = stickyRef.current;
    const track = trackRef.current;
    if (!section || !sticky || !track) return undefined;

    let rafId = null;

    const updateTrackPosition = () => {
      const sectionRect = section.getBoundingClientRect();
      const stickyRect = sticky.getBoundingClientRect();
      const vh = window.innerHeight;
      const stickyHeight = stickyRect.height || sticky.offsetHeight;
      const centerLockY = Math.max(72, (vh - stickyHeight) / 2);
      const maxTravel = Math.max(0, track.scrollWidth - (track.parentElement?.clientWidth || window.innerWidth) + 40);

      if (sectionRect.top >= centerLockY) {
        gsap.set(track, { x: 0 });
        return;
      }

      const totalStuckDist = Math.max(1, sectionRect.height - stickyHeight);
      const rawProgress = Math.min(1, Math.max(0, (centerLockY - sectionRect.top) / totalStuckDist));
      // short holds at both ends, so the first and last card rest before the slide starts and stops
      let progress = 0;
      if (rawProgress <= 0.06) progress = 0;
      else if (rawProgress >= 0.94) progress = 1;
      else progress = (rawProgress - 0.06) / 0.88;

      if (progress === 0) {
        gsap.set(track, { x: 0 });
      } else {
        gsap.to(track, { x: -progress * maxTravel, duration: 0.15, ease: 'power1.out', overwrite: 'auto' });
      }
    };

    const handleScroll = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateTrackPosition);
    };

    // capture on the document: the page scrolls inside a container, and scroll events do not bubble
    document.addEventListener('scroll', handleScroll, { passive: true, capture: true });
    window.addEventListener('resize', handleScroll, { passive: true });
    handleScroll();
    const t1 = setTimeout(handleScroll, 100);
    const t2 = setTimeout(handleScroll, 400);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      clearTimeout(t1);
      clearTimeout(t2);
      document.removeEventListener('scroll', handleScroll, { capture: true });
      window.removeEventListener('resize', handleScroll);
    };
  }, []);

  // The 7 Simplified Behavioral Affinity Clusters from Interviews
  const clusters = [
    {
      id: 3,
      clusterNumber: '01',
      targetPillar: 'ps2',
      name: 'Leaving the app for commute & traffic',
      tension: '24 of 37 searchers constantly left for Maps. Only 10 of the 31 who left came back and decided.',
      status: 'picked',
      pillarTag: 'Solved in Redesign · Problem 1',
      quote: '"I always switch to Google Maps to check how long it actually takes to get to my office at 9 AM."'
    },
    {
      id: 2,
      clusterNumber: '02',
      targetPillar: 'ps1',
      name: 'Photos vs. reality discrepancy',
      tension: '11 of 15 people who had not searched yet wanted real photos upfront. Two interviews described trips to flats that looked nothing like their listings.',
      status: 'picked',
      pillarTag: 'Solved in Redesign · Problem 2',
      quote: '"Some had one or two photos of the hall, and even lower ones didn\'t even have any. So I completely skipped those."'
    },
    {
      id: 5,
      clusterNumber: '03',
      targetPillar: 'ps34',
      name: 'Notification spam & alert fatigue',
      tension: 'Of 37 searchers, 8 said alerts came too late and 8 turned them off.',
      status: 'picked',
      pillarTag: 'Solved in Redesign · Problem 3',
      quote: '"I muted all notifications because it kept pinging me about places I had already seen or rejected."'
    },
    {
      id: 1,
      clusterNumber: '04',
      targetPillar: null,
      name: 'Unrealistic budget expectations',
      tension: 'Budgets are set by agents and owners, so the product cannot change this.',
      decision: 'Budgets come from agents and owners, outside what the app controls.',
      status: 'parked',
      pillarTag: 'Parked · Not the product’s call',
      quote: '"I expected a 2BHK in Indiranagar for 25k and thought the filters were hiding the good deals."'
    },
    {
      id: 4,
      clusterNumber: '05',
      targetPillar: null,
      name: 'Landlord & broker contact anxiety',
      tension: 'This only arises once you contact them, so the product cannot change it.',
      decision: 'It starts after a renter reaches out, so it sits outside the browsing flow.',
      status: 'parked',
      pillarTag: 'Parked · Not the product’s call',
      quote: '"Whenever I enter my number, three different brokers call me within ten minutes asking for requirements."'
    },
    {
      id: 6,
      clusterNumber: '06',
      targetPillar: null,
      name: 'High security deposit worries',
      tension: 'The deposit is the owner’s to set.',
      decision: 'The owner sets the deposit, so the app has no lever here.',
      status: 'parked',
      pillarTag: 'Parked · Not the product’s call',
      quote: '"My biggest fear isn\'t finding the flat, it\'s whether I will get my two-lakh deposit back when I leave."'
    },
    {
      id: 7,
      clusterNumber: '07',
      targetPillar: null,
      name: 'Already-rented flats left live',
      tension: 'Listings lag behind reality. NoBroker already has reporting, but updates take time as flats come and go.',
      decision: 'Parked, not dropped. Reporting already exists, and the refresh lag closes as the listing data catches up.',
      status: 'parked',
      pillarTag: 'Parked · Refresh lag',
      quote: '"Out of every five owners I call, two or three have already rented the place out weeks ago."'
    }
  ];

  const picked = clusters.filter((c) => c.status === 'picked');
  const parked = clusters.filter((c) => c.status === 'parked');

  const handleClusterClick = (cluster) => {
    playSound('pop', soundEnabled);
    if (cluster.targetPillar && onSelectSolvedPillar) {
      onSelectSolvedPillar(cluster.targetPillar);
    }
  };

  return (
    <section className="py-12 border-b border-zinc-200 dark:border-zinc-800 relative space-y-10">
      {/* Pinned while the solved cards slide sideways, then the page scrolls on */}
      <div ref={scrollSectionRef} className="relative h-[220vh]">
        <div ref={stickyRef} style={{ top: 'max(72px, calc(50vh - 260px))' }} className="sticky w-full space-y-8">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-widest text-orange-600 dark:text-orange-400 font-bold mb-2">
              <CaretRight size={14} weight="bold" />
              <span>03 · Synthesis & Affinity Mapping</span>
            </div>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold font-sans text-zinc-900 dark:text-white tracking-tight">
              Sorting Research into 7 Behavioral Patterns
            </h2>
            <p className="text-zinc-600 dark:text-zinc-300 text-sm sm:text-base max-w-4xl mt-2 leading-relaxed">
              Across 52 surveys and 7 interviews, tenant frustrations grouped into <strong>7 distinct patterns</strong>. I focused on <strong>three problems</strong> I could solve directly in the product and parked the market and legal issues outside our control.
            </p>
          </div>

          {/* Solved patterns: a light orange grain behind the cards */}
          <div className="relative rounded-3xl overflow-hidden border border-orange-500/10 bg-gradient-to-br from-orange-500/[0.06] via-orange-400/[0.02] to-transparent p-4 sm:p-6">
            <div aria-hidden="true" className="absolute inset-0 pointer-events-none opacity-[0.07]" style={{ backgroundImage: GRAIN }} />
            <div className="relative overflow-hidden">
              <div ref={trackRef} className="relative flex gap-5 sm:gap-6 will-change-transform pb-2">
                {picked.map((cluster) => (
                  <div
                    key={cluster.id}
                    onClick={() => handleClusterClick(cluster)}
                    className="shrink-0 w-[300px] sm:w-[520px] md:w-[600px] rounded-3xl p-7 sm:p-10 flex flex-col justify-between gap-6 bg-white dark:bg-[#121215] border border-zinc-200 dark:border-zinc-800/90 shadow-sm cursor-pointer hover:border-orange-500/50 transition-colors duration-300"
                  >
                    <div className="space-y-5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono uppercase tracking-wider px-3 py-1 rounded-full font-bold bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/30">
                          {cluster.pillarTag}
                        </span>
                        <span className="text-xs font-mono text-orange-600 dark:text-orange-400 font-bold flex items-center gap-1">
                          View Solution <ArrowRight size={12} weight="bold" />
                        </span>
                      </div>
                      <h4 className="text-xl sm:text-3xl font-bold font-sans text-zinc-900 dark:text-white tracking-tight leading-snug">
                        {cluster.name}
                      </h4>
                      <p className="text-sm sm:text-lg text-zinc-600 dark:text-zinc-300 leading-relaxed">
                        {cluster.tension}
                      </p>
                    </div>
                    <blockquote className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 italic pt-4 border-t border-zinc-200 dark:border-white/10 leading-relaxed">
                      {cluster.quote}
                    </blockquote>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Parked patterns: what was left out, and why */}
      <div className="space-y-4">
        <div className="text-xs font-mono uppercase tracking-widest text-zinc-500 dark:text-zinc-400 font-bold">
          Parked · 4 patterns I chose not to solve
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {parked.map((cluster) => (
            <div key={cluster.id} className="rounded-2xl p-5 space-y-2">
              <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                <span>{cluster.clusterNumber}</span>
                <span>· {cluster.pillarTag}</span>
              </div>
              <h4 className="text-base sm:text-lg font-bold font-sans text-zinc-900 dark:text-white">
                {cluster.name}
              </h4>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
                <strong className="font-semibold text-zinc-900 dark:text-white">Decision:</strong> {cluster.decision}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
