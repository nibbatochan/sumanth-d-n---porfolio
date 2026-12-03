import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from '@phosphor-icons/react';
import { ngData } from '../../data/namegeniusData';
import { useInView, usePrefersReducedMotion } from '../../utils/aboutMotion';
import { CrtScreen, KeycapTitle, NgSection, SpriteCanvas, drawMantis, useScrollProgress } from './motion';

const mono = 'font-mono';
const frame = 'rounded-2xl border-2 border-zinc-900 dark:border-white bg-white dark:bg-[#17171A] shadow-[0_6px_0_#18181B] dark:shadow-[0_6px_0_#fff] overflow-hidden';

// Items appear one after another once the list is on screen.
const useStaggerOn = (count, gap = 140) => {
  const ref = useRef(null);
  const seen = useInView(ref, { threshold: 0.3 });
  const reduced = usePrefersReducedMotion();
  const [n, setN] = useState(reduced ? count : 0);
  useEffect(() => {
    if (!seen || reduced) return undefined;
    const t = setInterval(() => setN((v) => { if (v + 1 >= count) clearInterval(t); return v + 1; }), gap);
    return () => clearInterval(t);
  }, [seen, reduced, count, gap]);
  return [ref, n];
};

// ---------------------------------------------------------------- 0. Hero
export const NgHero = ({ soundEnabled }) => {
  const d = ngData.hero;
  const [crt, setCrt] = useState(false);
  const [text, setText] = useState(false);
  useEffect(() => {
    const a = setTimeout(() => setText(true), 800);
    const b = setTimeout(() => setCrt(true), 1000);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);
  return (
    <section id="ng-hero" className="pt-28 sm:pt-32 pb-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
      <div className="lg:col-span-6 space-y-6">
        <p className={`${mono} text-sm sm:text-base uppercase tracking-widest text-orange-600 dark:text-orange-400`}>{d.label}</p>
        <KeycapTitle lines={d.titleLines} soundEnabled={soundEnabled} />
        <div className={`ng-body ${text ? 'ng-go' : ''} space-y-6`}>
          <p className="text-lg sm:text-xl leading-relaxed text-zinc-700 dark:text-zinc-300 max-w-xl">{d.line}</p>
          <dl className={`${mono} text-xs sm:text-sm grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5`}>
            {d.meta.map(([k, v]) => (
              <React.Fragment key={k}><dt className="uppercase tracking-widest text-zinc-500">{k}</dt><dd className="text-zinc-900 dark:text-white">{v}</dd></React.Fragment>
            ))}
          </dl>
          <a href={ngData.liveUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 font-semibold text-sm hover:bg-orange-600 dark:hover:bg-orange-500 dark:hover:text-white transition-colors">
            Open the live app <ArrowUpRight weight="bold" />
          </a>
        </div>
      </div>
      <div className="lg:col-span-6">
        <div className={frame} style={{ minHeight: 220 }}>
          <div className="flex gap-1.5 px-4 py-2.5 border-b-2 border-zinc-900 dark:border-white bg-[#fae127]">
            <i className="w-2.5 h-2.5 rounded-full bg-zinc-900" /><i className="w-2.5 h-2.5 rounded-full bg-zinc-900/60" /><i className="w-2.5 h-2.5 rounded-full bg-zinc-900/30" />
          </div>
          {crt && <CrtScreen src="/namegenius/d01-home.webp" alt="NameGenius home screen with the NG-01 pocket game console" />}
        </div>
      </div>
    </section>
  );
};

// ---------------------------------------------------------------- 1. Problem
export const NgProblem = ({ dark }) => {
  const d = ngData.problem;
  const [ref, n] = useStaggerOn(d.rows.length, 220);
  return (
    <NgSection id="ng-problem" domain={d.domain} status={d.status} dark={dark}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-10 items-start">
        <p className="text-2xl sm:text-3xl font-bold tracking-tight leading-snug">{d.text}</p>
        <ul ref={ref} className={`${mono} text-sm sm:text-base border-2 border-zinc-900 dark:border-white rounded-xl divide-y-2 divide-zinc-900 dark:divide-white bg-white dark:bg-[#17171A]`}>
          {d.rows.map(([name, status, kind], i) => (
            <li key={name} className={`ng-line ${i < n ? 'ng-on' : ''} flex justify-between gap-4 px-4 py-3`}>
              <span className="font-bold">{name}</span>
              <span className={kind === 'bad' ? 'text-red-600' : 'text-amber-600'}>{status}</span>
            </li>
          ))}
        </ul>
      </div>
    </NgSection>
  );
};

// ---------------------------------------------------------------- 2. Flow (sticky: scroll changes the screen)
export const NgFlow = ({ dark }) => {
  const d = ngData.flow;
  const track = useRef(null);
  const [step, setStep] = useState(0);
  useScrollProgress(track, (p) => setStep(Math.min(d.steps.length - 1, Math.floor(p * d.steps.length))), { span: 1 });
  const s = d.steps[step];
  return (
    <NgSection id="ng-flow" domain={d.domain} dark={dark}>
      <div ref={track} style={{ height: `${d.steps.length * 70}vh` }}>
        <div className="sticky top-24 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <ol className="md:col-span-5 space-y-4 order-2 md:order-1">
            {d.steps.map((st, i) => (
              <li key={st.title} className={`flex gap-4 transition-opacity duration-300 ${i === step ? 'opacity-100' : 'opacity-35'}`}>
                <span className="ng-cap shrink-0" style={{ fontSize: '1rem', width: '2.4rem', height: '2.4rem', padding: 0, boxShadow: i === step ? '0 2px 0 currentColor' : '0 5px 0 currentColor', transform: i === step ? 'translateY(3px)' : 'none', transition: 'transform 140ms ease-out, box-shadow 140ms ease-out' }}>{i + 1}</span>
                <div>
                  <h3 className="font-bold text-lg leading-snug">{st.title}</h3>
                  <p className="text-zinc-600 dark:text-zinc-400 text-sm sm:text-base">{st.text}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className={`md:col-span-7 order-1 md:order-2 ${frame}`}>
            <CrtScreen src={s.img} alt={s.title} />
          </div>
        </div>
      </div>
    </NgSection>
  );
};

// ---------------------------------------------------------------- 3. Game
export const NgGame = ({ dark }) => {
  const d = ngData.game;
  const [ref, n] = useStaggerOn(d.bosses.length, 150);
  return (
    <NgSection id="ng-game" domain={d.domain} dark={dark}>
      <div className="grid grid-cols-1 md:grid-cols-12 gap-10 items-start">
        <div className="md:col-span-7 space-y-6">
          <p className="text-2xl sm:text-3xl font-bold tracking-tight leading-snug">{d.text}</p>
          <div className={frame}><CrtScreen src="/namegenius/d12-lab.webp" alt="The testing lab with the boss roster" /></div>
        </div>
        <div className="md:col-span-5 space-y-6">
          <div className="flex items-center gap-5 rounded-xl border-2 border-zinc-900 dark:border-white bg-zinc-900 p-4">
            <SpriteCanvas draw={drawMantis} w={48} h={44} scale={3} />
            <div className={`${mono} text-xs text-zinc-300 uppercase tracking-widest`}>Mantis Sniper<br /><span className="text-zinc-500">drawn in code, 4-frame loop</span></div>
          </div>
          <ul ref={ref} className={`${mono} text-xs sm:text-sm space-y-2`}>
            {d.bosses.map(([name, hp], i) => (
              <li key={name} className={`ng-line ${i < n ? 'ng-on' : ''}`}>
                <div className="flex justify-between"><span>{`0${i + 1} ${name}`}</span><span className="text-zinc-500">{hp} HP</span></div>
                <div className="h-1.5 bg-zinc-200 dark:bg-zinc-800 mt-1"><div className="h-full bg-orange-500" style={{ width: `${(hp / 300) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
          <p className="text-zinc-600 dark:text-zinc-400 leading-relaxed">{d.lesson}</p>
        </div>
      </div>
    </NgSection>
  );
};

// ---------------------------------------------------------------- 4. Build (terminal starts when the cat's bolt lands)
export const NgBuild = ({ dark, go }) => {
  const d = ngData.build;
  const reduced = usePrefersReducedMotion();
  const [n, setN] = useState(reduced ? d.log.length : 0);
  useEffect(() => {
    if (!go || reduced) return undefined;
    const t = setInterval(() => setN((v) => { if (v + 1 >= d.log.length) clearInterval(t); return v + 1; }), 170);
    return () => clearInterval(t);
  }, [go, reduced, d.log.length]);
  const thumbs = d.log.filter((l) => l[3]);
  return (
    <NgSection id="ng-build" domain={d.domain} dark={dark} dither={false}>
      <div className="rounded-xl bg-zinc-900 text-zinc-100 p-5 sm:p-7 ng-term">
        <p className="text-zinc-500 mb-3">$ git log --since=2026-09-08 --reverse</p>
        {d.log.map(([date, msg, kind], i) => (
          <p key={date + msg} className={`ng-line ${i < n ? 'ng-on' : ''} flex gap-4 ${i === n - 1 && n < d.log.length ? 'ng-cur' : ''}`}>
            <span className="text-orange-400 shrink-0">{date}</span>
            <span className="text-zinc-500 shrink-0 w-14 hidden sm:inline">{kind}</span>
            <span>{msg}</span>
          </p>
        ))}
        <p className={`ng-line ${n >= d.log.length ? 'ng-on' : ''} mt-3 text-zinc-500`}>tools: {d.tools}</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mt-8">
        {thumbs.map(([date, msg, , img], i) => (
          <figure key={img} className="space-y-2">
            <div className={frame}><img src={img} alt={msg} loading="lazy" className="block w-full h-auto" /></div>
            <figcaption className={`${mono} text-xs text-zinc-500`}>{`Look ${i + 1} · ${date}`}</figcaption>
          </figure>
        ))}
      </div>
    </NgSection>
  );
};

// ---------------------------------------------------------------- 5. Learned
export const NgLearned = ({ dark }) => {
  const d = ngData.learned;
  const [ref, n] = useStaggerOn(d.points.length, 260);
  return (
    <NgSection id="ng-learned" domain={d.domain} dark={dark}>
      <ol ref={ref} className="space-y-6 max-w-3xl">
        {d.points.map((p, i) => (
          <li key={p} className={`ng-line ${i < n ? 'ng-on' : ''} flex gap-5 text-xl sm:text-2xl font-semibold leading-snug`}>
            <span className={`${mono} text-orange-600 dark:text-orange-400`}>{`0${i + 1}`}</span>{p}
          </li>
        ))}
      </ol>
    </NgSection>
  );
};

// ---------------------------------------------------------------- 6. End
export const NgEnd = ({ onBack, dark }) => (
  <section id="ng-end" className="relative py-24 sm:py-32 border-t border-zinc-200 dark:border-zinc-800">
    <div className="flex flex-wrap gap-4">
      <a href={ngData.liveUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-orange-600 text-white font-semibold hover:bg-orange-500 transition-colors">
        Open the live app <ArrowUpRight weight="bold" />
      </a>
      <button type="button" onClick={onBack} className="px-6 py-3.5 rounded-full border-2 border-zinc-900 dark:border-white font-semibold hover:bg-zinc-900 hover:text-white dark:hover:bg-white dark:hover:text-zinc-900 transition-colors">
        Back to work
      </button>
    </div>
  </section>
);
