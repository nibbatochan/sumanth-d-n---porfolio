// Vertical reveal list and progress beam adapted from Aceternity UI sticky-scroll-reveal and tracing-beam (MIT).
import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { csData } from '../../data/composiStoryData';
import { usePrefersReducedMotion } from '../../utils/aboutMotion';
import { usePinCentered } from './composiPin';
import { Kicker } from './sections';
import { Node3D } from './Node3D';

const PARTS = [
  {
    name: 'Instrument rows',
    line: 'Each row holds one instrument, with its icon and name on the left.',
  },
  {
    name: 'Notes',
    line: 'Green cells mark the notes that play as the bar moves across.',
  },
  {
    name: 'Knobs',
    line: 'Six knobs shape volume, tone, weight, reverb, echo, and drive.',
  },
  {
    name: 'Steps',
    line: 'Sixteen steps split one bar into beats, from left to right.',
  },
  {
    name: 'Phases',
    line: 'Cards chain into phases to build a full song with jump and loop.',
  },
];

// 01 What it is. Opens with project summary, then a pinned scroll story with 5 node parts on the left and 3D node on the right.
export const What = () => {
  const d = csData.what;
  const reduced = usePrefersReducedMotion();
  const { pinned, now, p, trackProps, stageProps, jump } = usePinCentered(PARTS.length, 55, false);
  const [selected, setSelected] = useState(0);
  const active = pinned ? now : selected;
  const build = pinned ? p : 1;
  const beamRatio = pinned ? p : active / Math.max(1, PARTS.length - 1);

  return (
    <section
      id="cs-what"
      className={
        pinned
          ? 'border-b border-zinc-200 dark:border-zinc-800'
          : 'pt-28 pb-16 sm:pt-32 sm:pb-20 border-b border-zinc-200 dark:border-zinc-800'
      }
    >
      <div {...trackProps}>
        <div
          {...stageProps}
          className={
            pinned
              ? `${stageProps.className} gap-8 pt-14 sm:pt-16 pb-4`
              : 'space-y-8'
          }
        >
          <div className="relative z-20 max-w-3xl">
            <div className="space-y-2">
              <Kicker>{d.kicker}</Kicker>
              <h2 className="font-display text-2xl sm:text-4xl font-semibold tracking-tight text-zinc-900 dark:text-white">
                {d.title}
              </h2>
            </div>
            <div className="mt-3 space-y-1.5">
              <p className="text-base sm:text-lg text-zinc-700 dark:text-zinc-200 leading-snug max-w-2xl">
                {d.lead}
              </p>
              <p className="text-sm sm:text-base text-zinc-500 dark:text-zinc-400 leading-snug max-w-2xl">
                {d.nodeText}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-8 md:gap-10 items-center">
            <div className="relative z-20 min-w-0">
              <div
                aria-hidden="true"
                className="absolute left-[7px] top-3 bottom-3 w-px bg-zinc-200 dark:bg-zinc-800 overflow-hidden"
              >
                <div
                  className={`h-full w-full origin-top bg-gradient-to-b from-[#c6f135] via-[#c6f135] to-[#c6f135]/40 ${
                    !pinned && !reduced ? 'transition-transform duration-200 ease-out' : ''
                  }`}
                  style={{ transform: `scaleY(${Math.min(1, Math.max(0, beamRatio)).toFixed(4)})` }}
                />
              </div>

              <ol className="space-y-1">
                {PARTS.map((part, i) => {
                  const isActive = i === active;
                  const passed = i < active;
                  return (
                    <li key={part.name} className="relative">
                      <span
                        aria-hidden="true"
                        className={`absolute left-[2px] top-[16px] sm:top-[17px] h-[11px] w-[11px] rounded-full border transition-colors duration-[350ms] ${
                          isActive
                            ? 'border-[#c6f135] bg-[#c6f135] shadow-[0_0_8px_rgba(198,241,53,0.65)]'
                            : passed
                              ? 'border-zinc-500 dark:border-zinc-500 bg-white dark:bg-[#09090a]'
                              : 'border-zinc-400 dark:border-zinc-700 bg-white dark:bg-[#09090a]'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => (pinned ? jump(i) : setSelected(i))}
                        aria-current={isActive ? 'step' : undefined}
                        className="w-full pl-7 py-2 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-zinc-400 dark:focus-visible:ring-white/60 rounded"
                      >
                        <motion.div
                          animate={{ opacity: isActive ? 1 : 0.35 }}
                          transition={{ duration: reduced ? 0 : 0.35, ease: 'easeInOut' }}
                        >
                          <div className="flex items-baseline gap-2.5">
                            <span
                              className={`font-mono text-[10px] tracking-widest ${
                                isActive ? 'text-zinc-900 dark:text-white' : 'text-zinc-500'
                              }`}
                            >
                              {String(i + 1).padStart(2, '0')}
                            </span>
                            <span className="font-display text-lg sm:text-xl font-semibold text-zinc-900 dark:text-white">
                              {part.name}
                            </span>
                          </div>
                          <AnimatePresence initial={false}>
                            {isActive && (
                              <motion.div
                                key="desc"
                                initial={reduced ? { opacity: 1, height: 'auto' } : { opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                transition={
                                  reduced
                                    ? { duration: 0 }
                                    : { duration: 0.35, ease: [0.22, 1, 0.36, 1] }
                                }
                                className="overflow-hidden"
                              >
                                <p className="pt-1.5 text-base sm:text-lg text-zinc-600 dark:text-zinc-300 leading-snug">
                                  {part.line}
                                </p>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </motion.div>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>

            <div className="relative z-[1] min-w-0">
              <Node3D build={build} active={active} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
