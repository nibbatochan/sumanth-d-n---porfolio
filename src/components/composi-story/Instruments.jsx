/*
 * Adapted patterns and licences:
 * - Circular ring geometry adapted from Magic UI (`docs/composi-page/references/code/magicui/orbiting-circles.json`, MIT License).
 * - Horizontal stream timing and connector concepts adapted from Magic UI (`marquee.json` & `animated-beam.json`, MIT License).
 * - Sticky scroll chapter structure inspired by Aceternity UI (`docs/composi-page/references/code/aceternity/sticky-scroll-reveal.json`, MIT License).
 */
import React, { useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Guitar,
  MusicNotes,
  PianoKeys,
  Sparkle,
  SpeakerHigh,
  SquaresFour,
  WaveSawtooth,
  Waveform,
} from '@phosphor-icons/react';
import { cn } from '../../lib/utils';
import { csData } from '../../data/composiStoryData';
import { usePrefersReducedMotion } from '../../utils/aboutMotion';
import { usePinCentered } from './composiPin';
import { InstrumentIcon } from './InstrumentIcon';
import { SoundCtx } from './blip';
import { isFastScroll, lockScroll } from './csScroller';
import { Kicker } from './sections';
import {
  playInstrument,
  preloadInstrumentMap,
  preloadInstruments,
  setInstrumentSoundEnabled,
} from './instrumentSound';

const EASE_OUT = [0.23, 1, 0.32, 1];
const EASE_IN_OUT = [0.77, 0, 0.175, 1];

const GROUP_BADGE_ICONS = {
  Drums: SpeakerHigh,
  Bass: Waveform,
  Keys: PianoKeys,
  Plucked: Guitar,
  'Strings and winds': MusicNotes,
  'Synth and texture': WaveSawtooth,
};

const GroupBadgeIcon = ({ group, size = 28, weight = 'duotone', className = '' }) => {
  if (group?.name === 'Tabla') {
    return <InstrumentIcon name="tabla" size={size} className={className} />;
  }
  const IconComp = GROUP_BADGE_ICONS[group?.name] || Sparkle;
  return (
    <IconComp
      size={size}
      weight={weight}
      className={cn('shrink-0 overflow-hidden', className)}
      aria-hidden="true"
    />
  );
};

// Map csData.works.instruments display names to exact InstrumentIcon keys in InstrumentIcon.jsx
const ICON_KEY_MAP = {
  'hi-hat': 'hat',
  'open hat': 'oh',
  'tabla fill': 'tablaFill',
  'tabla bass': 'tablaBass',
  'upright bass': 'uprightbass',
  'finger bass': 'rbxbass',
  'warm bass': 'dustybass',
  'synth bass': 'synthbass',
  Rhodes: 'rhodes',
  Wurlitzer: 'wurli',
  'e-grand': 'cp80',
  'nylon guitar': 'nylon',
  'electric guitar': 'eguitar',
  strings: 'synthstrings',
  'vinyl crackle': 'vinyl',
};

const toIconKey = (name) => ICON_KEY_MAP[name] || name;

const useSectionVisible = (ref) => {
  const [visible, setVisible] = useState(
    () => typeof IntersectionObserver === 'undefined'
  );
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { threshold: 0.02 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return visible;
};

// ---------------------------------------------------------------- Shared circular badge + playable instrument circle
const GroupBadge = ({
  group,
  showLimeDot = true,
  sizeClass = 'w-28 h-28 sm:w-32 sm:h-32',
  animateContent = false,
  reduced = false,
}) => (
  <div
    className={cn(
      'relative aspect-square shrink-0 rounded-full overflow-hidden bg-[#0e0e10] ring-1 ring-white/25 flex flex-col items-center justify-center px-4 text-center select-none shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_18px_40px_-20px_rgba(0,0,0,0.9)]',
      sizeClass
    )}
  >
    {showLimeDot && (
      <span
        aria-hidden="true"
        className="absolute top-3 right-7 h-1.5 w-1.5 rounded-full bg-[#c6f135]"
      />
    )}
    {animateContent && !reduced ? (
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={group.name}
          initial={{ opacity: 0, transform: 'scale(0.92)' }}
          animate={{ opacity: 1, transform: 'scale(1)' }}
          exit={{ opacity: 0, transform: 'scale(0.92)' }}
          transition={{ duration: 0.18, ease: EASE_OUT }}
          className="flex flex-col items-center justify-center gap-1.5"
        >
          <GroupBadgeIcon group={group} size={30} weight="duotone" className="text-white" />
          <span className="font-display text-xs sm:text-[13px] font-semibold leading-tight text-white">
            {group.name}
          </span>
        </motion.div>
      </AnimatePresence>
    ) : (
      <div className="flex flex-col items-center justify-center gap-1.5">
        <GroupBadgeIcon group={group} size={30} weight="duotone" className="text-white" />
        <span className="font-display text-xs sm:text-[13px] font-semibold leading-tight text-white">
          {group.name}
        </span>
      </div>
    )}
  </div>
);

const InstrumentCircle = ({ itemName, isLit, onTrigger, compact = false }) => (
  <button
    type="button"
    onClick={onTrigger}
    aria-label={`Play ${itemName}`}
    className={cn(
      'cs-inst-btn group flex flex-col items-center gap-2 text-center cursor-pointer focus-visible:outline-none',
      compact ? 'w-[74px] sm:w-[82px]' : 'w-[78px] sm:w-[88px]'
    )}
  >
    <span
      className={cn(
        'cs-inst-ring relative aspect-square shrink-0 rounded-full overflow-hidden grid place-items-center ring-1 transition-[background-color,border-color,box-shadow,transform] duration-200 ease-out active:scale-[0.95] group-focus-visible:ring-2 group-focus-visible:ring-white',
        compact ? 'w-14 h-14 sm:w-16 sm:h-16' : 'w-[66px] h-[66px] sm:w-[74px] sm:h-[74px]',
        isLit
          ? 'bg-zinc-900 ring-white/80 text-white shadow-[0_10px_28px_-12px_rgba(255,255,255,0.28)]'
          : 'bg-[#0e0e10] ring-white/15 text-zinc-200 group-hover:bg-zinc-900 group-hover:ring-white/45 group-hover:text-white'
      )}
    >
      <InstrumentIcon
        name={toIconKey(itemName)}
        size={compact ? 22 : 26}
        className="shrink-0 transition-colors duration-150"
      />
      {isLit && (
        <span
          aria-hidden="true"
          className="absolute top-1.5 right-2 h-1.5 w-1.5 rounded-full bg-[#c6f135]"
        />
      )}
    </span>
    <span
      className={cn(
        'font-mono text-[10px] sm:text-[11px] leading-tight tracking-wide capitalize transition-colors duration-150',
        isLit ? 'text-white font-semibold' : 'text-zinc-400 group-hover:text-zinc-200'
      )}
    >
      {itemName}
    </span>
  </button>
);

// ---------------------------------------------------------------- Arc of instruments rising from behind the central badge
const ARC_GROUP_VARIANTS = {
  hidden: {},
  visible: {},
  exit: {},
};

const ARC_ITEM_VARIANTS = {
  hidden: ({ dx, dy, reduced }) =>
    reduced
      ? { opacity: 1, transform: 'translate3d(0px, 0px, 0) scale(1)' }
      : { opacity: 0, transform: `translate3d(${dx}px, ${dy}px, 0) scale(0.84)` },
  visible: ({ idx, reduced }) => ({
    opacity: 1,
    transform: 'translate3d(0px, 0px, 0) scale(1)',
    transition: reduced
      ? { duration: 0 }
      : {
          opacity: { duration: 0.12, delay: idx * 0.022, ease: EASE_OUT },
          transform: { duration: 0.24, delay: idx * 0.022, ease: EASE_OUT },
        },
  }),
  exit: ({ dx, dy, idx, reduced }) =>
    reduced
      ? { opacity: 0, transition: { duration: 0 } }
      : {
          opacity: 0,
          transform: `translate3d(${dx}px, ${dy}px, 0) scale(0.84)`,
          transition: {
            opacity: { duration: 0.1, delay: idx * 0.008 + 0.03, ease: EASE_IN_OUT },
            transform: { duration: 0.16, delay: idx * 0.008, ease: EASE_IN_OUT },
          },
        },
};

const ArcCircles = ({
  group,
  badgeRef,
  activeIdx,
  onTrigger,
  onMounted,
  reduced,
  canRise,
}) => {
  const count = group.items.length;
  const slotRefs = useRef([]);
  const [offsets, setOffsets] = useState(null);

  useEffect(() => {
    onMounted(group);
  }, [group, onMounted]);

  const measureOffsets = useCallback(() => {
    const badgeEl = badgeRef.current;
    if (!badgeEl) return;
    const badgeRect = badgeEl.getBoundingClientRect();
    const badgeCenterX = badgeRect.left + badgeRect.width / 2;
    const badgeCenterY = badgeRect.top + badgeRect.height / 2;

    const next = group.items.map((_, idx) => {
      const slot = slotRefs.current[idx];
      if (!slot) return { dx: 0, dy: 140 };
      const slotRect = slot.getBoundingClientRect();
      const zoomScale = slot.offsetWidth > 0 ? slotRect.width / slot.offsetWidth : 1;
      const ringRadius = (slot.offsetWidth >= 84 ? 37 : 33) * zoomScale;
      const slotCenterX = slotRect.left + slotRect.width / 2;
      const slotCenterY = slotRect.top + ringRadius;
      return {
        dx: Math.round((badgeCenterX - slotCenterX) / zoomScale),
        dy: Math.round((badgeCenterY - slotCenterY) / zoomScale),
      };
    });

    setOffsets(next);
  }, [badgeRef, group]);

  useLayoutEffect(() => {
    if (reduced) {
      setOffsets(group.items.map(() => ({ dx: 0, dy: 0 })));
      return undefined;
    }
    measureOffsets();
    window.addEventListener('resize', measureOffsets);
    return () => window.removeEventListener('resize', measureOffsets);
  }, [group, reduced, measureOffsets]);

  const readyToAnimate = reduced || offsets !== null;

  return (
    <motion.div
      variants={ARC_GROUP_VARIANTS}
      initial="hidden"
      animate={readyToAnimate && canRise ? 'visible' : 'hidden'}
      exit="exit"
      className="flex flex-wrap lg:flex-nowrap items-start justify-center gap-2 sm:gap-3"
      role="group"
      aria-label={`${group.name} instruments`}
    >
      {group.items.map((itemName, idx) => {
        const u = count <= 1 ? 0 : (idx / (count - 1)) * 2 - 1;
        const arcY = Math.round(u * u * 30);
        const offset = offsets?.[idx] || { dx: 0, dy: 140 };

        return (
          <div
            key={`${group.name}-${itemName}`}
            ref={(el) => {
              slotRefs.current[idx] = el;
            }}
            style={{ marginTop: `${arcY}px` }}
          >
            {readyToAnimate ? (
              <motion.div
                variants={ARC_ITEM_VARIANTS}
                custom={{ dx: offset.dx, dy: offset.dy, idx, reduced }}
              >
                <InstrumentCircle
                  itemName={itemName}
                  isLit={activeIdx === idx}
                  onTrigger={() => onTrigger(itemName, idx)}
                />
              </motion.div>
            ) : (
              <div className="opacity-0 pointer-events-none" aria-hidden="true">
                <InstrumentCircle itemName={itemName} isLit={false} onTrigger={() => {}} />
              </div>
            )}
          </div>
        );
      })}
    </motion.div>
  );
};

const GroupStage = ({
  group,
  badgeOpen,
  arcReady,
  canDemo,
  reduced,
  soundOn,
}) => {
  const [badgeGroup, setBadgeGroup] = useState(group);
  const [activeIdx, setActiveIdx] = useState(-1);
  const badgeContainerRef = useRef(null);
  const demoTimersRef = useRef([]);
  const demoCanceledRef = useRef(false);

  const clearDemoTimers = useCallback(() => {
    demoTimersRef.current.forEach((id) => clearTimeout(id));
    demoTimersRef.current = [];
  }, []);

  const handleGroupMounted = useCallback((mountedGroup) => {
    setBadgeGroup(mountedGroup);
  }, []);

  useEffect(() => {
    if (!arcReady) setBadgeGroup(group);
  }, [arcReady, group]);

  // Preload this group's samples when sound is enabled
  useEffect(() => {
    if (soundOn) preloadInstruments(group.items);
  }, [group, soundOn]);

  const handleTrigger = (itemName, idx) => {
    demoCanceledRef.current = true;
    clearDemoTimers();
    setActiveIdx(idx);
    if (soundOn) {
      playInstrument(itemName, { semitone: 0, sound: true });
    }
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col items-center justify-center py-2">
      {/* Arc of playable circles above the central badge (lower z-index so circles emerge from behind the badge) */}
      <div className="relative z-10 w-full max-w-[840px] min-h-[112px] flex items-start justify-center">
        {(arcReady || reduced) && (
          <AnimatePresence mode="wait" initial={false}>
            <ArcCircles
              key={group.name}
              group={group}
              badgeRef={badgeContainerRef}
              activeIdx={activeIdx}
              onTrigger={handleTrigger}
              onMounted={handleGroupMounted}
              reduced={reduced}
              canRise={arcReady || reduced}
            />
          </AnimatePresence>
        )}
      </div>

      {/* Central group badge (higher z-index so circles rise from behind it and fall back behind it) */}
      <div
        ref={badgeContainerRef}
        className="relative z-20 mt-1 sm:mt-2 flex items-center justify-center"
      >
        <motion.div
          initial={reduced ? false : { opacity: 0, transform: 'scale(0.25)' }}
          animate={
            badgeOpen || reduced
              ? { opacity: 1, transform: 'scale(1)' }
              : { opacity: 0, transform: 'scale(0.25)' }
          }
          transition={{ duration: 0.24, ease: EASE_OUT }}
          className="flex flex-col items-center"
        >
          <GroupBadge
            group={badgeGroup}
            showLimeDot={activeIdx < 0}
            animateContent
            reduced={reduced}
          />
        </motion.div>
      </div>

      {/* Quiet caption below the badge */}
      <motion.p
        initial={false}
        animate={{ opacity: badgeOpen || reduced ? 1 : 0 }}
        transition={{ duration: 0.22, ease: EASE_OUT }}
        className="relative z-20 mt-2 font-mono text-[11px] uppercase tracking-[0.18em] text-zinc-400"
      >
        {badgeGroup.items.length} instruments · click to play
      </motion.p>
    </div>
  );
};

// ---------------------------------------------------------------- Final step: Quiet neutral Structure diagram
const MINI_NODE_PATTERN = [
  [1, 0, 1, 0],
  [0, 1, 0, 1],
  [1, 0, 0, 1],
];

const GROUP_PREVIEW_ITEMS = [
  { name: 'kick', label: 'Kick' },
  { name: 'bass', label: 'Bass' },
  { name: 'piano', label: 'Piano' },
];

const NOTE_DOT_ROWS = [
  { label: 'D#5', semitone: 15, cols: [1, 5] },
  { label: 'C5', semitone: 12, cols: [0, 3, 6] },
  { label: 'A#4', semitone: 10, cols: [2, 4] },
  { label: 'G4', semitone: 7, cols: [1, 5] },
  { label: 'C4', semitone: 0, cols: [0, 2, 4, 6] },
];

const NOTE_STEP_SEQUENCE = [
  { row: 4, col: 0, semitone: 0 },
  { row: 3, col: 1, semitone: 7 },
  { row: 2, col: 2, semitone: 10 },
  { row: 1, col: 3, semitone: 12 },
  { row: 2, col: 4, semitone: 10 },
  { row: 0, col: 5, semitone: 15 },
  { row: 1, col: 6, semitone: 12 },
];

const StructureDiagram = ({ animate, reduced, soundOn }) => {
  const captions = csData.works.instruments.organise;
  const [activeGroupIdx, setActiveGroupIdx] = useState(-1);
  const [seqIdx, setSeqIdx] = useState(0);

  useEffect(() => {
    if (soundOn) preloadInstruments(['kick', 'bass', 'piano']);
  }, [soundOn]);

  useEffect(() => {
    if (!animate || reduced) {
      setSeqIdx(3);
      return undefined;
    }
    const iv = setInterval(() => {
      setSeqIdx((s) => (s + 1) % NOTE_STEP_SEQUENCE.length);
    }, 380);
    return () => clearInterval(iv);
  }, [animate, reduced]);

  const activeNote = NOTE_STEP_SEQUENCE[seqIdx] || NOTE_STEP_SEQUENCE[0];

  return (
    <div className="flex-1 min-h-0 flex items-center justify-center py-4">
      <div className="relative w-full max-w-[820px] mx-auto grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-8 items-start">
        {/* Continuous thin grey horizontal connector line behind the three circles */}
        <div
          aria-hidden="true"
          className="hidden md:block pointer-events-none absolute top-[96px] left-[16.667%] right-[16.667%] h-px bg-zinc-700/85"
        />

        {/* Circle 1 (small): Node */}
        <motion.div
          initial={reduced ? false : { opacity: 0, transform: 'translateY(10px)' }}
          animate={{ opacity: 1, transform: 'translateY(0px)' }}
          transition={{ duration: 0.32, ease: EASE_OUT }}
          className="relative z-10 flex flex-col items-center text-center"
        >
          <div className="h-[192px] flex items-center justify-center">
            <div className="w-[104px] h-[104px] aspect-square shrink-0 rounded-full overflow-hidden bg-[#0e0e10] ring-1 ring-white/20 flex flex-col items-center justify-center gap-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
              {MINI_NODE_PATTERN.map((row, rIdx) => (
                <div key={rIdx} className="flex items-center gap-1.5">
                  {row.map((on, cIdx) => (
                    <span
                      key={cIdx}
                      className={cn(
                        'w-2.5 h-2 rounded-[2px]',
                        on ? 'bg-zinc-200' : 'bg-zinc-800'
                      )}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
          <div className="mt-4 space-y-1 max-w-[210px]">
            <h3 className="font-display text-xl font-semibold text-white">
              {captions[0][0]}
            </h3>
            <p className="text-xs sm:text-sm text-zinc-400 leading-snug">
              {captions[0][1]}
            </p>
          </div>
        </motion.div>

        {/* Mobile thin grey connector */}
        <div aria-hidden="true" className="md:hidden mx-auto w-px h-7 bg-zinc-700/85 -my-6" />

        {/* Circle 2 (medium): Group */}
        <motion.div
          initial={reduced ? false : { opacity: 0, transform: 'translateY(10px)' }}
          animate={{ opacity: 1, transform: 'translateY(0px)' }}
          transition={{ duration: 0.32, delay: reduced ? 0 : 0.06, ease: EASE_OUT }}
          className="relative z-10 flex flex-col items-center text-center"
        >
          <div className="h-[192px] flex items-center justify-center">
            <div className="w-[144px] h-[144px] aspect-square shrink-0 rounded-full overflow-hidden bg-[#0e0e10] ring-1 ring-white/25 flex items-center justify-center gap-2 px-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.07)]">
              {GROUP_PREVIEW_ITEMS.map((item, idx) => {
                const isLit = activeGroupIdx === idx;
                return (
                  <button
                    key={item.name}
                    type="button"
                    aria-label={`Play ${item.label}`}
                    onClick={() => {
                      setActiveGroupIdx(idx);
                      if (soundOn) playInstrument(item.name, { semitone: 0, sound: true });
                    }}
                    className={cn(
                      'w-9 h-9 aspect-square shrink-0 rounded-full overflow-hidden grid place-items-center ring-1 cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white',
                      isLit
                        ? 'bg-zinc-800 ring-white/75 text-white'
                        : 'bg-zinc-900/90 ring-white/15 text-zinc-300 hover:ring-white/45 hover:text-white'
                    )}
                  >
                    <InstrumentIcon name={toIconKey(item.name)} size={16} />
                  </button>
                );
              })}
            </div>
          </div>
          <div className="mt-4 space-y-1 max-w-[220px]">
            <h3 className="font-display text-xl font-semibold text-white">
              {captions[1][0]}
            </h3>
            <p className="text-xs sm:text-sm text-zinc-400 leading-snug">
              {captions[1][1]}
            </p>
          </div>
        </motion.div>

        {/* Mobile thin grey connector */}
        <div aria-hidden="true" className="md:hidden mx-auto w-px h-7 bg-zinc-700/85 -my-6" />

        {/* Circle 3 (large): Note rows with small note dots inside */}
        <motion.div
          initial={reduced ? false : { opacity: 0, transform: 'translateY(10px)' }}
          animate={{ opacity: 1, transform: 'translateY(0px)' }}
          transition={{ duration: 0.32, delay: reduced ? 0 : 0.12, ease: EASE_OUT }}
          className="relative z-10 flex flex-col items-center text-center"
        >
          <div className="h-[192px] flex items-center justify-center">
            <div
              className="w-[192px] h-[192px] aspect-square shrink-0 rounded-full overflow-hidden bg-[#0e0e10] ring-1 ring-white/30 flex flex-col items-center justify-center gap-2.5 p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
              role="group"
              aria-label="Note row dots"
            >
              {NOTE_DOT_ROWS.map((row, rIdx) => (
                <div key={row.label} className="flex items-center gap-2.5">
                  {Array.from({ length: 7 }, (_, cIdx) => {
                    const isOn = row.cols.includes(cIdx);
                    const isLimeDot = activeNote.row === rIdx && activeNote.col === cIdx;
                    const stepPos = NOTE_STEP_SEQUENCE.findIndex((s) => s.col === cIdx);
                    return (
                      <button
                        key={cIdx}
                        type="button"
                        aria-label={`Play note ${row.label}`}
                        onClick={() => {
                          if (stepPos >= 0) setSeqIdx(stepPos);
                          if (soundOn) playInstrument('piano', { semitone: row.semitone, sound: true });
                        }}
                        className={cn(
                          'h-2.5 w-2.5 rounded-full cursor-pointer transition-transform duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white',
                          isLimeDot
                            ? 'bg-[#c6f135] scale-125'
                            : isOn
                              ? 'bg-zinc-200 hover:scale-110'
                              : 'bg-zinc-800 hover:bg-zinc-600'
                        )}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
          <div className="mt-4 space-y-1 max-w-[220px]">
            <h3 className="font-display text-xl font-semibold text-white">
              Note rows
            </h3>
            <p className="text-xs sm:text-sm text-zinc-400 leading-snug">
              {captions[2][1]}
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- Exported chapter: 04 · Instruments
export const InstrumentsChapter = ({ soundEnabled }) => {
  const d = csData.works.instruments;
  const groups = d.groups;
  const totalSteps = groups.length + 1;

  const ctxSound = useContext(SoundCtx);
  const soundOn = soundEnabled ?? ctxSound;
  const reduced = usePrefersReducedMotion();
  const sectionRef = useRef(null);
  const stageContentRef = useRef(null);
  const visible = useSectionVisible(sectionRef);

  const pin = usePinCentered(totalSteps, 55, false);
  const [settledStep, setSettledStep] = useState(0);
  useEffect(() => {
    if (!pin.pinned) return;
    if (pin.now < 0) {
      setSettledStep(0);
    } else if (pin.settled) {
      setSettledStep(pin.now);
    }
  }, [pin.pinned, pin.settled, pin.now]);
  const active = pin.pinned ? settledStep : Math.max(0, pin.now);
  const canAnimate = !reduced && visible && (!pin.pinned || pin.settled);
  const hasArrived = pin.pinned ? (pin.settled && pin.now >= 0) : visible;
  const canDemo = visible && hasArrived;

  // Ordered entry choreography: section text loads first -> central badge opens -> group circles rise out
  const [headerEntered, setHeaderEntered] = useState(() => reduced);
  const [headerDone, setHeaderDone] = useState(() => reduced);
  const [badgeOpen, setBadgeOpen] = useState(() => reduced);
  const [arcReady, setArcReady] = useState(() => reduced);

  useEffect(() => {
    if (reduced) {
      setHeaderEntered(true);
      setHeaderDone(true);
      setBadgeOpen(true);
      setArcReady(true);
      return undefined;
    }
    if (!visible) {
      setHeaderEntered(false);
      setHeaderDone(false);
      setBadgeOpen(false);
      setArcReady(false);
      return undefined;
    }
    setHeaderEntered(true);
    const t = setTimeout(() => setHeaderDone(true), 300);
    return () => clearTimeout(t);
  }, [visible, reduced]);

  // Each group repeats the same order: its tag appears -> the circle pops open at the centre -> the instruments spread out from it.
  // The page holds still until the group has fully loaded, so groups always arrive one after another.
  useEffect(() => {
    if (reduced) return undefined;
    setBadgeOpen(false);
    setArcReady(false);
    if (!headerDone || !hasArrived) return undefined;
    const items = groups[active]?.items.length || 4;
    const q = isFastScroll() ? 0.4 : 1; // a hard flick plays the same sequence about 2.5 times quicker
    const t1 = setTimeout(() => setBadgeOpen(true), 90 * q);
    const t2 = setTimeout(() => setArcReady(true), (90 + 200) * q);
    lockScroll((90 + 200 + items * 22 + 160) * q);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [headerDone, hasArrived, reduced, active, groups]);

  // Track which unpinned item is lit so unpinned fallback stays interactive
  const [unpinnedLit, setUnpinnedLit] = useState(null);

  useEffect(() => {
    setInstrumentSoundEnabled(soundOn);
    if (soundOn) preloadInstrumentMap();
  }, [soundOn]);

  // Upward exit transition after the last step while the next section rises underneath
  useEffect(() => {
    const el = stageContentRef.current;
    if (!el) return undefined;

    if (!pin.pinned || reduced) {
      el.style.transform = '';
      el.style.opacity = '';
      return undefined;
    }

    const sectionEl = sectionRef.current;
    const box = sectionEl?.closest('.overflow-y-auto');
    if (!sectionEl || !box) return undefined;

    let raf = 0;
    const updateExit = () => {
      raf = 0;
      const stageEl = el.parentElement;
      if (!sectionEl || !stageEl) return;
      const sr = box.getBoundingClientRect();
      const r = sectionEl.getBoundingClientRect();
      const sh = stageEl.getBoundingClientRect().height;
      const scrolled = sr.top - r.top;
      const maxTravel = Math.max(1, r.height - sh);
      const rawP = scrolled / maxTravel;
      const exitP = Math.min(1, Math.max(0, (rawP - 0.88) / 0.12));

      if (exitP <= 0.001) {
        el.style.transform = '';
        el.style.opacity = '';
      } else {
        el.style.transform = `translate3d(0, ${-(exitP * 26).toFixed(2)}vh, 0)`;
        el.style.opacity = String(Number((1 - exitP * 0.78).toFixed(3)));
      }
    };

    const tick = () => {
      if (!raf) raf = requestAnimationFrame(updateExit);
    };

    box.addEventListener('scroll', tick, { passive: true });
    window.addEventListener('resize', tick);
    tick();

    return () => {
      box.removeEventListener('scroll', tick);
      window.removeEventListener('resize', tick);
      cancelAnimationFrame(raf);
    };
  }, [pin.pinned, reduced]);

  const progressPct = Math.max(0, Math.min(1, active / Math.max(1, totalSteps - 1)));
  const isStructureStep = active >= groups.length;
  const activeGroup = !isStructureStep ? groups[active] : null;

  return (
    <section
      id="cs-instruments"
      ref={sectionRef}
      className="border-b border-zinc-800 text-white"
    >
      <style>{`
        @media (hover: hover) and (pointer: fine) {
          .cs-inst-btn:hover .cs-inst-ring {
            transform: translateY(-2px) scale(1.04);
          }
        }
      `}</style>

      <div {...pin.trackProps}>
        <div
          {...pin.stageProps}
          className={
            pin.pinned
              ? `${pin.stageProps.className} overflow-hidden`
              : 'py-16 space-y-12'
          }
        >
          <div
            ref={stageContentRef}
            className={
              pin.pinned
                ? 'min-h-0 flex flex-col justify-center gap-5 py-4 will-change-transform'
                : 'space-y-12'
            }
          >
            {/* Section header loads first on entry */}
            <motion.div
              initial={reduced ? false : { opacity: 0, transform: 'translate3d(0, 14px, 0)' }}
              animate={
                headerEntered || reduced
                  ? { opacity: 1, transform: 'translate3d(0, 0, 0)' }
                  : { opacity: 0, transform: 'translate3d(0, 14px, 0)' }
              }
              transition={{ duration: 0.28, ease: EASE_OUT }}
              className="space-y-2 max-w-3xl shrink-0"
            >
              <Kicker>{d.kicker}</Kicker>
              <h2 className="font-display text-2xl sm:text-4xl font-semibold tracking-tight text-white">
                {d.title}
              </h2>
              <p className="text-sm sm:text-base text-zinc-400 leading-snug max-w-2xl">
                {d.lead}
              </p>
            </motion.div>

            {pin.pinned ? (
              <>
                {/* Top group step bar: white, zinc and grey only */}
                <motion.div
                  initial={reduced ? false : { opacity: 0 }}
                  animate={{ opacity: headerEntered || reduced ? 1 : 0 }}
                  transition={{ duration: 0.24, delay: reduced ? 0 : 0.08, ease: EASE_OUT }}
                  className="relative shrink-0 flex items-center justify-between gap-1 xl:gap-1.5 py-2 border-y border-white/[0.08]"
                  role="tablist"
                  aria-label="Instrument groups"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute left-5 right-5 top-1/2 -translate-y-1/2 h-px bg-white/10"
                  >
                    <div
                      className="h-full w-full origin-left bg-white/75 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]"
                      style={{ transform: `scaleX(${progressPct})` }}
                    />
                  </div>

                  {groups.map((grp, i) => {
                    const isNow = i === active;
                    const isEarlierOrNow = i <= active;
                    return (
                      <div
                        key={grp.name}
                        className="relative z-10"
                        style={
                          reduced
                            ? undefined
                            : {
                                opacity: headerDone && i <= active ? 1 : 0,
                                transform: headerDone && i <= active ? 'none' : 'translateY(10px)',
                                transition: 'opacity 180ms cubic-bezier(0.23,1,0.32,1), transform 180ms cubic-bezier(0.23,1,0.32,1)',
                                transitionDelay: '0ms',
                              }
                        }
                      >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={isNow}
                        aria-label={grp.name}
                        onClick={() => pin.jump(i)}
                        className="relative z-10 flex items-center gap-1.5 px-1.5 py-1 rounded-full bg-[#09090a] cursor-pointer transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                      >
                        <span
                          className={cn(
                            'grid h-9 w-9 aspect-square shrink-0 place-items-center rounded-full overflow-hidden ring-1 transition-[background-color,color,border-color,transform] duration-200',
                            isNow
                              ? 'bg-white text-zinc-950 ring-transparent scale-105'
                              : isEarlierOrNow
                                ? 'bg-zinc-900 text-zinc-200 ring-white/30'
                                : 'bg-[#0e0e10] text-zinc-500 ring-white/15 hover:text-zinc-300'
                          )}
                        >
                          <GroupBadgeIcon
                            group={grp}
                            size={18}
                            weight={isNow ? 'bold' : 'duotone'}
                          />
                        </span>
                        <span
                          className={cn(
                            isNow ? 'hidden xl:inline' : 'hidden',
                            'whitespace-nowrap font-mono text-[10px] uppercase tracking-wider transition-colors',
                            isNow
                              ? 'text-white font-semibold'
                              : isEarlierOrNow
                                ? 'text-zinc-300'
                                : 'text-zinc-500'
                          )}
                        >
                          {grp.name}
                        </span>
                      </button>
                      </div>
                    );
                  })}

                  {/* Final structure step tab */}
                  <button
                    type="button"
                    role="tab"
                    aria-selected={isStructureStep}
                    aria-label="Node structure"
                    onClick={() => pin.jump(groups.length)}
                    style={reduced ? undefined : { opacity: isStructureStep ? 1 : 0, transform: isStructureStep ? 'none' : 'translateY(10px)', transition: 'opacity 180ms ease, transform 180ms ease', pointerEvents: isStructureStep ? 'auto' : 'none' }}
                    className="relative z-10 flex items-center gap-1.5 px-1.5 py-1 rounded-full bg-[#09090a] cursor-pointer transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <span
                      className={cn(
                        'grid h-9 w-9 aspect-square shrink-0 place-items-center rounded-full overflow-hidden ring-1 transition-[background-color,color,border-color,transform] duration-200',
                        isStructureStep
                          ? 'bg-white text-zinc-950 ring-transparent scale-105'
                          : 'bg-[#0e0e10] text-zinc-500 ring-white/15 hover:text-zinc-300'
                      )}
                    >
                      <SquaresFour
                        size={18}
                        weight={isStructureStep ? 'bold' : 'duotone'}
                        className="shrink-0 overflow-hidden"
                        aria-hidden="true"
                      />
                    </span>
                    <span
                      className={cn(
                        isStructureStep ? 'hidden xl:inline' : 'hidden',
                        'whitespace-nowrap font-mono text-[10px] uppercase tracking-wider',
                        isStructureStep ? 'text-white font-semibold' : 'text-zinc-500'
                      )}
                    >
                      Structure
                    </span>
                  </button>
                </motion.div>

                {/* Active step body */}
                <div className="relative flex-1 min-h-0 flex flex-col">
                  <AnimatePresence mode="wait" initial={false}>
                    {!isStructureStep && activeGroup ? (
                      <motion.div
                        key="group-stage"
                        initial={reduced ? false : { opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={
                          reduced
                            ? undefined
                            : { opacity: 0, transform: 'translate3d(0, -10px, 0)' }
                        }
                        transition={{ duration: 0.22, ease: EASE_IN_OUT }}
                        className="flex-1 min-h-0 flex flex-col"
                      >
                        <GroupStage
                          group={activeGroup}
                          badgeOpen={badgeOpen}
                          arcReady={arcReady}
                          canDemo={canDemo}
                          reduced={reduced}
                          soundOn={soundOn}
                        />
                      </motion.div>
                    ) : (
                      <motion.div
                        key="structure-diagram"
                        initial={reduced ? false : { opacity: 0, transform: 'translateY(12px)' }}
                        animate={{ opacity: 1, transform: 'translateY(0px)' }}
                        exit={
                          reduced
                            ? undefined
                            : { opacity: 0, transform: 'translateY(-10px)' }
                        }
                        transition={{ duration: 0.3, ease: EASE_OUT }}
                        className="flex-1 min-h-0 flex flex-col"
                      >
                        <StructureDiagram
                          animate={canAnimate}
                          reduced={reduced}
                          soundOn={soundOn}
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </>
            ) : (
              /* Unpinned & reduced-motion fallback: circular badges + circular playable rows + neutral structure */
              <div className="space-y-14">
                <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
                  {groups.map((grp, grpIdx) => {
                    return (
                      <div
                        key={grp.name}
                        className="py-8 flex flex-col md:flex-row md:items-center gap-6 md:gap-8"
                      >
                        <div className="shrink-0 flex justify-center md:justify-start">
                          <GroupBadge
                            group={grp}
                            showLimeDot={grpIdx === 0 && !unpinnedLit}
                            sizeClass="w-28 h-28 sm:w-32 sm:h-32"
                          />
                        </div>

                        <div className="flex flex-wrap items-start justify-center md:justify-start gap-3 sm:gap-4">
                          {grp.items.map((itemName, itemIdx) => {
                            const key = `${grp.name}:${itemName}`;
                            const isLit = unpinnedLit === key;
                            const staggerY = itemIdx % 2 === 1 ? 8 : 0;
                            return (
                              <div
                                key={key}
                                style={reduced ? undefined : { transform: `translateY(${staggerY}px)` }}
                              >
                                <InstrumentCircle
                                  itemName={itemName}
                                  compact
                                  isLit={isLit}
                                  onTrigger={() => {
                                    setUnpinnedLit(key);
                                    if (soundOn) {
                                      playInstrument(itemName, { semitone: 0, sound: true });
                                    }
                                  }}
                                />
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <StructureDiagram animate={false} reduced={reduced} soundOn={soundOn} />
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
