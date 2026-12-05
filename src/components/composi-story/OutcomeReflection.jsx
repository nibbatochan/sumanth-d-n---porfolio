// NumberTicker adapted from Magic UI "number-ticker" (MIT License, https://magicui.design).
import React, { useEffect, useRef } from 'react';
import { useMotionValue, useSpring } from 'motion/react';
import { ArrowLeft, ArrowSquareOut } from '@phosphor-icons/react';
import { csData } from '../../data/composiStoryData';
import { cn } from '../../lib/utils';
import { useInView, usePrefersReducedMotion } from '../../utils/aboutMotion';
import { Kicker } from './sections';
import { SoundNode3D } from './SoundNode3D';

const NumberTicker = ({ value, active, reduced, className = '' }) => {
  const ref = useRef(null);
  const num = Number.parseInt(value, 10);
  const isNumeric = Number.isFinite(num);
  const motionValue = useMotionValue(reduced && isNumeric ? num : 0);
  const springValue = useSpring(motionValue, {
    damping: 60,
    stiffness: 100,
  });

  useEffect(() => {
    if (!isNumeric) return;
    if (reduced || active) {
      motionValue.set(num);
    }
  }, [active, isNumeric, motionValue, num, reduced]);

  useEffect(() => {
    if (!isNumeric) return undefined;
    return springValue.on('change', (latest) => {
      if (ref.current) {
        ref.current.textContent = Intl.NumberFormat('en-US').format(Math.round(latest));
      }
    });
  }, [isNumeric, springValue]);

  if (!isNumeric) {
    return <span className={className}>{value}</span>;
  }

  return (
    <span ref={ref} className={cn('inline-block tabular-nums', className)}>
      {reduced ? Intl.NumberFormat('en-US').format(num) : '0'}
    </span>
  );
};

const ChapterHead = ({ kicker, title, lead }) => (
  <div className="space-y-2 max-w-3xl">
    <Kicker>{kicker}</Kicker>
    <h2 className="font-display text-2xl sm:text-4xl font-semibold tracking-tight text-zinc-900 dark:text-white">
      {title}
    </h2>
    {lead && (
      <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-300 leading-snug max-w-2xl">
        {lead}
      </p>
    )}
  </div>
);

export const OutcomeChapter = () => {
  const d = csData.outcome;
  const reduced = usePrefersReducedMotion();
  const statsRef = useRef(null);
  const statsSeen = useInView(statsRef, { threshold: 0.25, once: true });

  return (
    <section
      id="cs-outcome"
      className="py-20 sm:py-28 border-b border-zinc-200 dark:border-zinc-800 space-y-12"
    >
      <ChapterHead kicker={d.kicker} title={d.title} lead={d.lead} />

      <div className="space-y-4">
        <dl
          ref={statsRef}
          className="grid grid-cols-2 sm:grid-cols-4 gap-6 border-y border-zinc-200 dark:border-zinc-800 py-8"
        >
          {d.facts.map(([num, label]) => (
            <div key={label} className="space-y-1">
              <dt className="font-display text-4xl sm:text-5xl font-bold tabular-nums text-zinc-900 dark:text-white">
                <NumberTicker value={num} active={statsSeen} reduced={reduced} />
              </dt>
              <dd className="font-mono text-[11px] uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                {label}
              </dd>
            </div>
          ))}
        </dl>
        <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-snug">
          {d.drumNote}
        </p>
      </div>

      <SoundNode3D />

      <div className="grid md:grid-cols-2 gap-10 border-t border-zinc-200 dark:border-zinc-800 pt-10">
        <div className="space-y-4">
          <h3 className="font-mono text-[11px] uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
            Shipped
          </h3>
          <ul className="space-y-2.5">
            {d.shipped.map((s) => (
              <li
                key={s}
                className="flex items-center gap-2.5 text-zinc-800 dark:text-zinc-100 leading-snug"
              >
                <span
                  aria-hidden="true"
                  className="h-2 w-2 shrink-0 rounded-[2px] bg-[#c6f135]"
                />
                <span>{s}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-4">
          <h3 className="font-mono text-[11px] uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
            Core lessons
          </h3>
          <ul className="space-y-2.5 text-zinc-600 dark:text-zinc-400 leading-snug">
            {d.lessons.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </div>
      </div>

    </section>
  );
};

export const ReflectionChapter = () => {
  const d = csData.reflection;
  const reduced = usePrefersReducedMotion();
  const sectionRef = useRef(null);
  const inView = useInView(sectionRef, { threshold: 0.15, once: true });
  const visible = reduced || inView;

  const columns = [
    { num: '01', heading: 'What I explored', items: d.explored },
    { num: '02', heading: 'What I learned', items: d.learnings },
  ];

  let itemSeq = 0;

  return (
    <section
      id="cs-reflection"
      ref={sectionRef}
      className="pt-20 sm:pt-28 pb-2 space-y-12"
    >
      <ChapterHead kicker={d.kicker} title={d.title} lead={d.intro} />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-10 border-t border-zinc-200 dark:border-zinc-800 pt-10">
        {columns.map((col) => (
          <div key={col.heading} className="space-y-4">
            <div className="flex items-baseline gap-2.5 border-b border-zinc-200 dark:border-white/10 pb-3">
              <span className="font-mono text-[11px] tracking-widest text-lime-600 dark:text-[#c6f135]">
                {col.num}
              </span>
              <h3 className="font-mono text-[11px] uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                {col.heading}
              </h3>
            </div>

            <ul className="divide-y divide-zinc-200/80 dark:divide-white/[0.08]">
              {col.items.map((item) => {
                const seq = itemSeq;
                itemSeq += 1;
                return (
                  <li
                    key={item}
                    className={cn(
                      'py-3.5 first:pt-0 last:pb-0 text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed',
                      !reduced &&
                        'transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.23,1,0.32,1)]',
                      !reduced && (visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3')
                    )}
                    style={
                      reduced
                        ? undefined
                        : { transitionDelay: visible ? `${seq * 55}ms` : '0ms' }
                    }
                  >
                    {item}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
};

// The last thing on the page: two buttons, after the Reflection.
export const ClosingActions = ({ onBack }) => {
  const reduced = usePrefersReducedMotion();
  const btnBase =
    'h-11 rounded-full inline-flex items-center justify-center gap-2 px-6 font-mono text-[12px] font-bold uppercase tracking-wider focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c6f135] focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#09090a] ' +
    (reduced
      ? ''
      : 'transition-[background-color,border-color,color,transform,filter] duration-200 ease-out active:scale-[0.98]');

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      window.location.hash = '';
    }
  };

  return (
    <section id="cs-actions" className="py-0">
      <div className="flex flex-wrap items-center gap-3">
        <a
          href={csData.liveUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={`${btnBase} bg-[#c6f135] text-[#09090a] hover:brightness-110`}
        >
          <span>Open Composi live</span>
          <ArrowSquareOut size={15} weight="bold" aria-hidden="true" />
        </a>

        <button
          type="button"
          onClick={handleBack}
          className={`${btnBase} border border-zinc-300 dark:border-white/15 text-zinc-700 dark:text-zinc-200 hover:border-zinc-400 dark:hover:border-white/35 hover:bg-zinc-100 dark:hover:bg-white/5 hover:text-zinc-900 dark:hover:text-white`}
        >
          <ArrowLeft size={15} weight="bold" aria-hidden="true" />
          <span>Back to Work</span>
        </button>
      </div>
      <p className="mt-6 max-w-2xl font-mono text-[10px] leading-relaxed tracking-wide text-zinc-500">
        Sounds: tonejs-instruments and FluidR3_GM (CC BY 3.0), VSCO 2 CE and FreePats (CC0), Karoryfer Big Rusty Drums (CC0), jRhodes3d (CC BY-NC 4.0, non-commercial). Full list in the app.
      </p>
    </section>
  );
};
