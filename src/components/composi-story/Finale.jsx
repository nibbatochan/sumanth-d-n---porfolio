// Spotlight grid ("magic-card") and background grid ("retro-grid") adapted from Magic UI (MIT licence, https://magicui.design).
import React, { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { motion, useMotionTemplate, useMotionValue, useSpring } from 'motion/react';
import {
  ArrowLeft,
  ArrowSquareOut,
  ClipboardText,
  Copy,
  Desktop,
  Ear,
  EnvelopeSimple,
  Faders,
  Flag,
  Gauge,
  Hammer,
  Headphones,
  MagnifyingGlass,
  MusicNotes,
  Scales,
  Shuffle,
  Sparkle,
  SpeakerHigh,
  Stack,
  TestTube,
  Warning,
  Waveform,
} from '@phosphor-icons/react';
import { csData } from '../../data/composiStoryData';
import { designerProfile } from '../../data/portfolioData';
import { cn } from '../../lib/utils';
import { useInView, usePrefersReducedMotion } from '../../utils/aboutMotion';
import { usePinCentered } from './composiPin';
import { SoundCtx, useBlip } from './blip';
import { Kicker } from './sections';

const ICONS = {
  ClipboardText,
  Hammer,
  TestTube,
  Headphones,
  Scales,
  Desktop,
  Gauge,
  MusicNotes,
  Stack,
  Ear,
  Flag,
  Shuffle,
  Warning,
  SpeakerHigh,
  Waveform,
  MagnifyingGlass,
  Copy,
  Faders,
  ArrowSquareOut,
  EnvelopeSimple,
  ArrowLeft,
  Sparkle,
};

const Icon = ({ name, size = 20, weight = 'duotone', className = '' }) => {
  const C = ICONS[name] || Sparkle;
  return <C size={size} weight={weight} className={className} aria-hidden="true" />;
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

// ---------------------------------------------------------------- (1) ProcessChapter
const StepContent = ({ step, index, total, animateItems, activeKey }) => {
  let itemOffset = 0;

  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <p className="font-mono text-[11px] uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
          {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
        </p>
        <h3 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-900 dark:text-white">
          {step.title}
        </h3>
        <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-300 leading-snug max-w-2xl">
          {step.line}
        </p>
      </div>

      <div key={activeKey} className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3 pt-1">
        {step.blocks.map((block) => {
          const baseIdx = itemOffset;
          itemOffset += block.items.length;
          return (
            <div key={block.heading} className="space-y-1.5">
              <h4 className="font-mono text-[11px] uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                {block.heading}
              </h4>
              <ul className="space-y-1.5">
                {block.items.map((item, j) => {
                  const seq = baseIdx + j;
                  return (
                    <li
                      key={item}
                      className="flex items-start gap-2 text-sm text-zinc-700 dark:text-zinc-300 leading-snug"
                      style={
                        animateItems
                          ? {
                              animation: `cs-process-item-in 320ms cubic-bezier(0.23, 1, 0.32, 1) ${seq * 60}ms both`,
                            }
                          : undefined
                      }
                    >
                      <span
                        aria-hidden="true"
                        className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-[2px] bg-[#c6f135]"
                      />
                      <span>{item}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const ProcessChapter = () => {
  const d = csData.process;
  const blip = useBlip();
  const reduced = usePrefersReducedMotion();
  const { pinned, now, p, trackProps, stageProps, jump, settled } = usePinCentered(5, 55, false);
  const [settledStep, setSettledStep] = useState(0);
  useEffect(() => {
    if (!pinned) return;
    if (now < 0) {
      setSettledStep(0);
    } else if (settled) {
      setSettledStep(now);
    }
  }, [pinned, settled, now]);
  const at = pinned ? settledStep : Math.max(0, now);
  const count = d.steps.length;
  // Continuous position along the pipeline: 0 at the first step centre, count-1 at the last. Follows the scroll.
  const pos = pinned ? Math.min(count - 1, Math.max(0, p * count - 0.5)) : count - 1;

  return (
    <section id="cs-process" className="border-b border-zinc-200 dark:border-zinc-800">
      <style>{`
        @keyframes cs-process-item-in {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @media (prefers-reduced-motion: reduce) {
          .cs-process-reduced { animation: none !important; }
        }
      `}</style>
      <div {...trackProps}>
        <div
          {...stageProps}
          className={pinned ? stageProps.className : 'py-20 sm:py-28'}
        >
          <ChapterHead kicker={d.kicker} title={d.title} />

          {/* Pipeline row */}
          <ol
            className="relative flex items-center justify-between w-full max-w-3xl mt-8"
            aria-label="Process steps"
          >
            <span
              aria-hidden="true"
              className="absolute left-5 right-5 top-1/2 -translate-y-1/2 h-px bg-zinc-300 dark:bg-zinc-700"
            />
            <span
              aria-hidden="true"
              className="absolute left-5 top-1/2 -translate-y-1/2 h-px bg-[#c6f135]"
              style={{
                width: `calc((100% - 2.5rem) * ${pos / Math.max(1, count - 1)})`,
              }}
            />
            {d.steps.map((step, i) => {
              const reached = !pinned || i <= pos + 0.05;
              const isCurrent = pinned && i === at;
              return (
                <li key={step.title} className="relative z-10">
                  <button
                    type="button"
                    onClick={() => {
                      blip(i);
                      if (pinned) jump?.(i);
                    }}
                    aria-label={`Step ${i + 1}: ${step.title}`}
                    aria-current={isCurrent ? 'step' : undefined}
                    title={step.title}
                    className={`grid h-10 w-10 place-items-center rounded-full ring-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c6f135] ${
                      reduced ? '' : 'transition-[background-color,color,transform,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]'
                    } ${
                      reached
                        ? 'bg-[#c6f135] text-black ring-transparent'
                        : 'bg-zinc-100 dark:bg-[#0e0e10] text-zinc-500 dark:text-zinc-400 ring-zinc-300 dark:ring-white/15 hover:text-zinc-900 dark:hover:text-white'
                    } ${isCurrent ? 'scale-115 shadow-[0_0_16px_rgba(198,241,53,0.3)]' : ''}`}
                  >
                    <Icon name={step.icon} size={18} />
                  </button>
                </li>
              );
            })}
          </ol>

          {/* Steps strip (pinned) or stacked list (not pinned) */}
          {pinned ? (
            <div className="overflow-hidden w-full mt-10">
              <div
                className="flex will-change-transform"
                style={{ transform: `translateX(-${pos * 100}%)` }}
              >
                {d.steps.map((step, i) => {
                  const isActive = i === at;
                  const animateItems = isActive && !reduced && settled;
                  return (
                    <div key={step.title} className="w-full shrink-0 pr-2">
                      <StepContent
                        step={step}
                        index={i}
                        total={count}
                        animateItems={animateItems}
                        activeKey={animateItems ? `step-${at}` : `idle-${i}`}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-10 mt-10">
              {d.steps.map((step, i) => (
                <div
                  key={step.title}
                  className="border-t border-zinc-200 dark:border-zinc-800 pt-8 first:border-t-0 first:pt-0"
                >
                  <StepContent
                    step={step}
                    index={i}
                    total={count}
                    animateItems={false}
                    activeKey={step.title}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

// ---------------------------------------------------------------- (2) DecisionsChapter
const RETRO_ANIMATION_DURATION_S = 24;
const RETRO_GRID_HEIGHT_RATIO = 3;
const RETRO_GRID_LINE_ALIGNMENT_OFFSET_PX = 0.5;
const RETRO_GRID_LINE_ANTIALIAS_MULTIPLIER = 0.9;
const RETRO_GRID_LINE_WIDTH_PX = 0.92;
const RETRO_GRID_START_OFFSET_RATIO = -0.5;
const RETRO_GRID_WIDTH_RATIO = 6;
const RETRO_GRID_X_OFFSET_RATIO = -2;
const RETRO_MAX_ANGLE = 89;
const RETRO_MAX_DPR = 2;
const RETRO_MIN_ANGLE = 1;
const RETRO_PERSPECTIVE_PX = 200;
const RETRO_FALLBACK_ANIMATION = 'cs-retro-grid-scroll';

const RETRO_VERTEX_SHADER = `
attribute vec2 a_position;

void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const RETRO_FRAGMENT_SHADER = `
#extension GL_OES_standard_derivatives : enable
precision highp float;

uniform vec2 u_container_size;
uniform vec2 u_viewport_size;
uniform vec4 u_line_color;
uniform float u_angle;
uniform float u_cell_size;
uniform float u_device_pixel_ratio;
uniform float u_time;

const float animationDurationSeconds = ${RETRO_ANIMATION_DURATION_S.toFixed(1)};
const float gridHeightRatio = ${RETRO_GRID_HEIGHT_RATIO.toFixed(1)};
const float gridStartOffsetRatio = ${RETRO_GRID_START_OFFSET_RATIO.toFixed(1)};
const float gridWidthRatio = ${RETRO_GRID_WIDTH_RATIO.toFixed(1)};
const float gridXOffsetRatio = ${RETRO_GRID_X_OFFSET_RATIO.toFixed(1)};
const float gridLineAlignmentOffsetPx = ${RETRO_GRID_LINE_ALIGNMENT_OFFSET_PX.toFixed(1)};
const float gridLineAntialiasMultiplier = ${RETRO_GRID_LINE_ANTIALIAS_MULTIPLIER.toFixed(1)};
const float horizontalLodLevelOneEndPx = 5.6;
const float horizontalLodLevelOneStartPx = 2.8;
const float horizontalLodLevelTwoEndPx = 3.0;
const float horizontalLodLevelTwoStartPx = 1.4;
const float horizontalCompressionEndPx = 2.8;
const float horizontalCompressionStartPx = 1.2;
const float lineWidthPx = ${RETRO_GRID_LINE_WIDTH_PX.toFixed(2)};
const float perspectivePx = ${RETRO_PERSPECTIVE_PX.toFixed(1)};
const float gridTravelRatio = 0.5;
const float verticalCompressionEndPx = 2.6;
const float verticalCompressionStartPx = 1.0;
const float verticalEdgeCompressionEnd = 0.95;
const float verticalEdgeCompressionStart = 0.45;
const float verticalLodLevelEnd = 0.64;
const float verticalLodLevelStart = 0.22;
const float verticalTopCompressionEndCells = 6.0;
const float verticalTopCompressionStartCells = 2.0;

float renderGridLine(
  float wrappedCoord,
  float antiAliasWidth,
  float softnessBoost
) {
  return 1.0 - smoothstep(
    lineWidthPx,
    lineWidthPx + (antiAliasWidth * (1.5 + softnessBoost)),
    wrappedCoord
  );
}

void main() {
  float angle = radians(clamp(u_angle, 1.0, 89.0));
  float sinAngle = sin(angle);
  float cosAngle = cos(angle);
  vec2 screen = vec2(
    (gl_FragCoord.x / u_device_pixel_ratio) - (u_container_size.x * 0.5),
    (u_container_size.y * 0.5) - (gl_FragCoord.y / u_device_pixel_ratio)
  );

  vec3 rayOrigin = vec3(0.0, 0.0, perspectivePx);
  vec3 rayDirection = normalize(vec3(screen, -perspectivePx));
  vec3 planeXAxis = vec3(1.0, 0.0, 0.0);
  vec3 planeYAxis = vec3(0.0, cosAngle, sinAngle);
  vec3 planeNormal = normalize(cross(planeXAxis, planeYAxis));
  float denominator = dot(rayDirection, planeNormal);

  if (abs(denominator) < 0.0001) {
    discard;
  }

  float distanceToPlane = dot(-rayOrigin, planeNormal) / denominator;

  if (distanceToPlane <= 0.0) {
    discard;
  }

  vec3 hitPoint = rayOrigin + (rayDirection * distanceToPlane);
  float localX = hitPoint.x;
  float localY = dot(hitPoint, planeYAxis);
  float gridWidth = u_viewport_size.x * gridWidthRatio;
  float gridHeight = u_viewport_size.y * gridHeightRatio;
  float gridScrollSpeed = (gridHeight * gridTravelRatio) / animationDurationSeconds;
  float patternOffsetY = u_time * gridScrollSpeed;
  float gridLeft = (-0.5 * u_container_size.x) + (gridXOffsetRatio * u_container_size.x);
  float gridTop = (-0.5 * u_container_size.y) + (gridStartOffsetRatio * gridHeight);
  vec2 planePosition = vec2(localX - gridLeft, localY - gridTop);

  if (
    planePosition.x < 0.0 ||
    planePosition.y < 0.0 ||
    planePosition.x > gridWidth ||
    planePosition.y > gridHeight
  ) {
    discard;
  }

  vec2 patternPosition = vec2(planePosition.x, planePosition.y - patternOffsetY);
  vec2 wrapped = mod(
    patternPosition + vec2(gridLineAlignmentOffsetPx),
    u_cell_size
  );
  vec2 patternDerivative = max(fwidth(patternPosition), vec2(0.0001));
  vec2 antiAliasWidth = patternDerivative * gridLineAntialiasMultiplier;
  float horizontalCellSpanPx = u_cell_size / patternDerivative.y;
  float horizontalCompression = 1.0 - smoothstep(
    horizontalCompressionStartPx,
    horizontalCompressionEndPx,
    horizontalCellSpanPx
  );
  float verticalCellSpanPx = u_cell_size / patternDerivative.x;
  float sideDistance = abs((planePosition.x / gridWidth) * 2.0 - 1.0);
  float verticalEdgeCompression = smoothstep(
    verticalEdgeCompressionStart,
    verticalEdgeCompressionEnd,
    sideDistance
  );
  float verticalTopCompression = 1.0 - smoothstep(
    u_cell_size * verticalTopCompressionStartCells,
    u_cell_size * verticalTopCompressionEndCells,
    planePosition.y
  );
  float verticalCompression =
    (1.0 - smoothstep(
      verticalCompressionStartPx,
      verticalCompressionEndPx,
      verticalCellSpanPx
    )) * verticalEdgeCompression * verticalTopCompression;
  float horizontalSoftnessBoost = 1.0 + (horizontalCompression * 3.0);
  float verticalSoftnessBoost = 1.0 + (verticalCompression * 3.5);
  float verticalLod = smoothstep(
    verticalLodLevelStart,
    verticalLodLevelEnd,
    verticalCompression
  );
  float verticalLineFine = renderGridLine(
    wrapped.x,
    antiAliasWidth.x,
    verticalSoftnessBoost
  );
  float verticalWrappedLod = mod(
    patternPosition.x + gridLineAlignmentOffsetPx,
    u_cell_size * 2.0
  );
  float verticalLineCoarse = renderGridLine(
    verticalWrappedLod,
    antiAliasWidth.x,
    verticalSoftnessBoost + verticalLod
  );
  float verticalLine = max(
    verticalLineFine * (1.0 - verticalLod),
    verticalLineCoarse * verticalLod
  );
  float horizontalLodLevelOne = 1.0 - smoothstep(
    horizontalLodLevelOneStartPx,
    horizontalLodLevelOneEndPx,
    horizontalCellSpanPx
  );
  float horizontalLodLevelTwo = 1.0 - smoothstep(
    horizontalLodLevelTwoStartPx,
    horizontalLodLevelTwoEndPx,
    horizontalCellSpanPx
  );
  float horizontalLineFine = renderGridLine(
    wrapped.y,
    antiAliasWidth.y,
    horizontalSoftnessBoost
  );
  float horizontalWrappedLodOne = mod(
    patternPosition.y + gridLineAlignmentOffsetPx,
    u_cell_size * 2.0
  );
  float horizontalWrappedLodTwo = mod(
    patternPosition.y + gridLineAlignmentOffsetPx,
    u_cell_size * 4.0
  );
  float horizontalLineCoarse = renderGridLine(
    horizontalWrappedLodOne,
    antiAliasWidth.y,
    horizontalSoftnessBoost + horizontalLodLevelOne
  );
  float horizontalLineExtraCoarse = renderGridLine(
    horizontalWrappedLodTwo,
    antiAliasWidth.y,
    horizontalSoftnessBoost + horizontalLodLevelOne + horizontalLodLevelTwo
  );
  float horizontalLineReduced = max(
    horizontalLineFine * (1.0 - horizontalLodLevelOne),
    horizontalLineCoarse * horizontalLodLevelOne
  );
  float horizontalLine = max(
    horizontalLineReduced * (1.0 - horizontalLodLevelTwo),
    horizontalLineExtraCoarse * horizontalLodLevelTwo
  );
  float line = max(verticalLine, horizontalLine);

  if (line <= 0.001) {
    discard;
  }

  float alpha = u_line_color.a * line;
  gl_FragColor = vec4(u_line_color.rgb * alpha, alpha);
}
`;

let retroColorCtx;

const clampNum = (value, min, max) => Math.min(Math.max(value, min), max);

const createRetroShader = (gl, type, source) => {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  gl.deleteShader(shader);
  return null;
};

const createRetroProgram = (gl) => {
  const vertexShader = createRetroShader(gl, gl.VERTEX_SHADER, RETRO_VERTEX_SHADER);
  const fragmentShader = createRetroShader(gl, gl.FRAGMENT_SHADER, RETRO_FRAGMENT_SHADER);
  if (!vertexShader || !fragmentShader) return null;
  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);
    return null;
  }
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);
  gl.deleteShader(vertexShader);
  gl.deleteShader(fragmentShader);
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  gl.deleteProgram(program);
  return null;
};

const getRetroProgramInfo = (gl, program) => {
  const attributeLocation = gl.getAttribLocation(program, 'a_position');
  const angle = gl.getUniformLocation(program, 'u_angle');
  const cellSize = gl.getUniformLocation(program, 'u_cell_size');
  const containerSize = gl.getUniformLocation(program, 'u_container_size');
  const devicePixelRatio = gl.getUniformLocation(program, 'u_device_pixel_ratio');
  const lineColor = gl.getUniformLocation(program, 'u_line_color');
  const time = gl.getUniformLocation(program, 'u_time');
  const viewportSize = gl.getUniformLocation(program, 'u_viewport_size');
  if (
    attributeLocation < 0 ||
    !angle ||
    !cellSize ||
    !containerSize ||
    !devicePixelRatio ||
    !lineColor ||
    !time ||
    !viewportSize
  ) {
    return null;
  }
  return {
    attributeLocation,
    program,
    uniforms: {
      angle,
      cellSize,
      containerSize,
      devicePixelRatio,
      lineColor,
      time,
      viewportSize,
    },
  };
};

const isDarkDocument = (colorScheme) => {
  const root = document.documentElement;
  if (root.classList.contains('dark')) return true;
  if (root.classList.contains('light')) return false;
  return colorScheme.matches;
};

const resolveRetroColor = (color, element) => {
  const resolver = document.createElement('span');
  resolver.style.color = color;
  resolver.style.opacity = '0';
  resolver.style.pointerEvents = 'none';
  resolver.style.position = 'absolute';
  element.appendChild(resolver);
  const resolvedColor = getComputedStyle(resolver).color;
  resolver.remove();

  if (retroColorCtx === undefined) {
    const c = document.createElement('canvas');
    c.width = 1;
    c.height = 1;
    retroColorCtx = c.getContext('2d', { willReadFrequently: true });
  }
  if (!retroColorCtx) return new Float32Array([0.85, 0.85, 0.88, 1]);
  retroColorCtx.clearRect(0, 0, 1, 1);
  retroColorCtx.fillStyle = resolvedColor;
  retroColorCtx.fillRect(0, 0, 1, 1);
  const pixel = retroColorCtx.getImageData(0, 0, 1, 1).data;
  return new Float32Array([
    pixel[0] / 255,
    pixel[1] / 255,
    pixel[2] / 255,
    pixel[3] / 255,
  ]);
};

const DecisionsRetroGrid = ({
  className = '',
  angle = 56,
  cellSize = 64,
  opacity = 0.08,
  lightLineColor = '#52525b',
  darkLineColor = '#e4e4e7',
  paused = false,
  reduced = false,
}) => {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const [isWebGlReady, setIsWebGlReady] = useState(false);
  const angleRef = useRef(angle);
  const cellSizeRef = useRef(cellSize);
  const darkLineColorRef = useRef(darkLineColor);
  const lightLineColorRef = useRef(lightLineColor);
  const pausedRef = useRef(paused);
  const reducedRef = useRef(reduced);
  const syncSceneRef = useRef(null);

  useEffect(() => {
    angleRef.current = angle;
    cellSizeRef.current = cellSize;
    darkLineColorRef.current = darkLineColor;
    lightLineColorRef.current = lightLineColor;
    pausedRef.current = paused;
    reducedRef.current = reduced;
    syncSceneRef.current?.();
  }, [angle, cellSize, darkLineColor, lightLineColor, paused, reduced]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return undefined;

    const colorScheme = window.matchMedia('(prefers-color-scheme: dark)');
    let animationFrameId = null;
    let currentWidth = 0;
    let currentHeight = 0;
    let currentDpr = 1;
    let gl = null;
    let isVisible = true;
    let isContextLost = false;
    let lineColor = resolveRetroColor(lightLineColorRef.current, container);
    let positionBuffer = null;
    let programInfo = null;
    let elapsed = 0;
    let lastTimestamp = 0;

    const getContext = () => {
      const nextGl = canvas.getContext('webgl', {
        alpha: true,
        antialias: true,
        premultipliedAlpha: true,
      });
      if (!nextGl || !nextGl.getExtension('OES_standard_derivatives')) return null;
      return nextGl;
    };

    const releasePipeline = (shouldDelete) => {
      if (shouldDelete && gl) {
        if (positionBuffer) gl.deleteBuffer(positionBuffer);
        if (programInfo) gl.deleteProgram(programInfo.program);
      }
      positionBuffer = null;
      programInfo = null;
      if (shouldDelete) gl = null;
    };

    const initializePipeline = () => {
      const nextGl = getContext();
      if (!nextGl) {
        releasePipeline(false);
        return false;
      }
      gl = nextGl;
      releasePipeline(true);
      gl = nextGl;

      const program = createRetroProgram(nextGl);
      if (!program) return false;
      const nextInfo = getRetroProgramInfo(nextGl, program);
      if (!nextInfo) {
        nextGl.deleteProgram(program);
        return false;
      }
      const nextBuffer = nextGl.createBuffer();
      if (!nextBuffer) {
        nextGl.deleteProgram(program);
        return false;
      }
      nextGl.bindBuffer(nextGl.ARRAY_BUFFER, nextBuffer);
      nextGl.bufferData(
        nextGl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 3, -1, -1, 3]),
        nextGl.STATIC_DRAW
      );
      positionBuffer = nextBuffer;
      programInfo = nextInfo;
      return true;
    };

    const updateLineColor = () => {
      const activeColor = isDarkDocument(colorScheme)
        ? darkLineColorRef.current
        : lightLineColorRef.current;
      lineColor = resolveRetroColor(activeColor, container);
    };

    const resizeCanvas = () => {
      currentWidth = Math.floor(container.clientWidth);
      currentHeight = Math.floor(container.clientHeight);
      if (currentWidth === 0 || currentHeight === 0 || !gl) return;
      currentDpr = Math.min(window.devicePixelRatio || 1, RETRO_MAX_DPR);
      canvas.width = Math.floor(currentWidth * currentDpr);
      canvas.height = Math.floor(currentHeight * currentDpr);
      canvas.style.width = `${currentWidth}px`;
      canvas.style.height = `${currentHeight}px`;
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const draw = () => {
      if (
        currentWidth === 0 ||
        currentHeight === 0 ||
        !gl ||
        !positionBuffer ||
        !programInfo ||
        isContextLost
      ) {
        return;
      }
      gl.useProgram(programInfo.program);
      gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
      gl.enableVertexAttribArray(programInfo.attributeLocation);
      gl.vertexAttribPointer(programInfo.attributeLocation, 2, gl.FLOAT, false, 0, 0);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(
        programInfo.uniforms.angle,
        clampNum(angleRef.current, RETRO_MIN_ANGLE, RETRO_MAX_ANGLE)
      );
      gl.uniform1f(programInfo.uniforms.cellSize, Math.max(cellSizeRef.current, 1));
      gl.uniform2f(programInfo.uniforms.containerSize, currentWidth, currentHeight);
      gl.uniform1f(programInfo.uniforms.devicePixelRatio, currentDpr);
      gl.uniform4fv(programInfo.uniforms.lineColor, lineColor);
      gl.uniform1f(programInfo.uniforms.time, reducedRef.current ? 0 : elapsed);
      gl.uniform2f(programInfo.uniforms.viewportSize, window.innerWidth, window.innerHeight);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const stopAnimation = () => {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
      }
      lastTimestamp = 0;
    };

    const shouldAnimate = () =>
      !reducedRef.current &&
      !pausedRef.current &&
      isVisible &&
      document.visibilityState === 'visible';

    const frame = (timestamp) => {
      if (!shouldAnimate()) {
        animationFrameId = null;
        lastTimestamp = 0;
        return;
      }
      if (lastTimestamp) {
        const dt = Math.min(0.05, Math.max(0, (timestamp - lastTimestamp) / 1000));
        elapsed += dt;
      }
      lastTimestamp = timestamp;
      draw();
      animationFrameId = requestAnimationFrame(frame);
    };

    const syncScene = () => {
      if (isContextLost) {
        stopAnimation();
        setIsWebGlReady(false);
        return;
      }
      if (!gl || !positionBuffer || !programInfo) {
        if (!initializePipeline()) {
          stopAnimation();
          setIsWebGlReady(false);
          return;
        }
      }
      resizeCanvas();
      if (currentWidth === 0 || currentHeight === 0) {
        stopAnimation();
        return;
      }
      updateLineColor();
      draw();
      setIsWebGlReady(true);
      if (!shouldAnimate()) {
        stopAnimation();
        return;
      }
      if (animationFrameId === null) {
        lastTimestamp = 0;
        animationFrameId = requestAnimationFrame(frame);
      }
    };

    syncSceneRef.current = syncScene;

    const resizeObserver = new ResizeObserver(() => syncScene());
    resizeObserver.observe(container);

    const intersectionObserver = new IntersectionObserver(([entry]) => {
      isVisible = entry?.isIntersecting ?? false;
      if (isVisible) syncScene();
      else stopAnimation();
    });
    intersectionObserver.observe(container);

    const themeObserver = new MutationObserver(() => syncScene());
    themeObserver.observe(document.documentElement, {
      attributeFilter: ['class'],
      attributes: true,
    });

    const handleVisibility = () => syncScene();
    const handleResize = () => syncScene();
    const handleContextLost = (event) => {
      event.preventDefault();
      isContextLost = true;
      stopAnimation();
      releasePipeline(false);
      setIsWebGlReady(false);
    };
    const handleContextRestored = () => {
      isContextLost = false;
      syncScene();
    };

    colorScheme.addEventListener('change', handleVisibility);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('resize', handleResize);
    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    syncScene();

    return () => {
      stopAnimation();
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      themeObserver.disconnect();
      colorScheme.removeEventListener('change', handleVisibility);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
      syncSceneRef.current = null;
      releasePipeline(!isContextLost);
    };
  }, []);

  const normalizedAngle = clampNum(angle, RETRO_MIN_ANGLE, RETRO_MAX_ANGLE);
  const normalizedCellSize = Math.max(cellSize, 1);
  const playState = paused || reduced ? 'paused' : 'running';
  const fallbackGridBase = {
    backgroundRepeat: 'repeat',
    backgroundSize: `${normalizedCellSize}px ${normalizedCellSize}px`,
    transform: 'translateY(-50%)',
    animation: reduced
      ? 'none'
      : `${RETRO_FALLBACK_ANIMATION} ${RETRO_ANIMATION_DURATION_S}s linear infinite`,
    animationPlayState: playState,
  };

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-0 w-full h-full overflow-hidden', className)}
      style={{
        opacity,
        maskImage: 'linear-gradient(to bottom, transparent 0%, black 18%, black 82%, transparent 100%)',
        WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 18%, black 82%, transparent 100%)',
      }}
    >
      <style>{`
        @keyframes ${RETRO_FALLBACK_ANIMATION} {
          from { transform: translateY(-50%); }
          to { transform: translateY(0); }
        }
        @media (prefers-reduced-motion: reduce) {
          [data-cs-retro-scroll="true"] {
            animation: none !important;
            transform: translateY(-50%) !important;
          }
        }
      `}</style>
      {!isWebGlReady && (
        <div className="absolute inset-0" style={{ perspective: `${RETRO_PERSPECTIVE_PX}px` }}>
          <div className="absolute inset-0" style={{ transform: `rotateX(${normalizedAngle}deg)` }}>
            <div
              data-cs-retro-scroll="true"
              className="absolute inset-[0%_0px] ml-[-200%] h-[300vh] w-[600vw] origin-[100%_0_0] dark:hidden"
              style={{
                ...fallbackGridBase,
                backgroundImage: `linear-gradient(to right, ${lightLineColor} 1px, transparent 0), linear-gradient(to bottom, ${lightLineColor} 1px, transparent 0)`,
              }}
            />
            <div
              data-cs-retro-scroll="true"
              className="absolute inset-[0%_0px] ml-[-200%] hidden h-[300vh] w-[600vw] origin-[100%_0_0] dark:block"
              style={{
                ...fallbackGridBase,
                backgroundImage: `linear-gradient(to right, ${darkLineColor} 1px, transparent 0), linear-gradient(to bottom, ${darkLineColor} 1px, transparent 0)`,
              }}
            />
          </div>
        </div>
      )}
      <canvas
        ref={canvasRef}
        className={cn('absolute inset-0 w-full h-full', isWebGlReady ? 'opacity-100' : 'opacity-0')}
      />
    </div>
  );
};

const DECISION_CELL_BORDERS = [
  '',
  'border-t border-zinc-200 dark:border-white/10 sm:border-t-0 sm:border-l lg:border-t-0 lg:border-l',
  'border-t border-zinc-200 dark:border-white/10 lg:border-t-0 lg:border-l',
  'border-t border-zinc-200 dark:border-white/10 sm:border-l lg:border-l-0',
  'border-t border-zinc-200 dark:border-white/10 lg:border-l',
  'border-t border-zinc-200 dark:border-white/10 sm:border-l lg:border-l',
];

const SPOTLIGHT_SIZE = 380;


// Subtle ASCII corners, the same glyph ramp and wave as the NameGenius page texture. Static, built once.
const CORNER_ASCII = (() => {
  const set = ' .:-=+*#%@';
  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const rows = [];
  for (let y = 0; y < 11; y++) {
    let r = '';
    for (let x = 0; x < 30; x++) {
      const w = 0.5 + 0.5 * Math.sin(x / 5 + y / 3);
      r += set[Math.min(set.length - 1, Math.floor((w * 0.6 + rnd() * 0.5) * set.length))];
    }
    rows.push(r);
  }
  return rows.join('\n');
})();
const CornerAscii = ({ className = '', mask }) => (
  <pre
    aria-hidden="true"
    className={cn('pointer-events-none absolute m-0 select-none font-mono text-[9px] leading-[9px] whitespace-pre text-zinc-900/[0.10] dark:text-white/[0.09]', className)}
    style={{ WebkitMaskImage: mask, maskImage: mask }}
  >
    {CORNER_ASCII}
  </pre>
);

const DecisionCell = ({ iconName, title, line, index, reduced, onBlip }) => {
  const cellRef = useRef(null);
  const inView = useInView(cellRef, { threshold: 0.18, once: true });
  const entered = reduced || inView;
  const baseDelay = index * 55;

  return (
    <li
      ref={cellRef}
      className={cn(
        DECISION_CELL_BORDERS[index] ?? 'border-t border-zinc-200 dark:border-white/10',
        !reduced && 'transition-[opacity,transform] duration-[420ms] ease-[cubic-bezier(0.23,1,0.32,1)]',
        !reduced && (entered ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4')
      )}
      style={reduced ? undefined : { transitionDelay: entered ? `${baseDelay}ms` : '0ms' }}
    >
      <button
        type="button"
        onClick={() => onBlip(index)}
        className="cs-decision-btn group relative flex flex-col justify-between gap-6 h-full w-full text-left p-6 sm:p-8 overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#c6f135]"
      >
        <CornerAscii className="left-0 top-0" mask="radial-gradient(ellipse 85% 85% at 0% 0%, #000 0%, transparent 70%)" />
        <CornerAscii className="right-0 bottom-0" mask="radial-gradient(ellipse 85% 85% at 100% 100%, #000 0%, transparent 70%)" />
        <div className="flex items-start justify-between gap-4 w-full">
          <span
            className="mt-1 shrink-0 inline-flex"
            style={
              reduced
                ? undefined
                : {
                    opacity: entered ? 1 : 0,
                    clipPath: entered ? 'inset(0 0% 0 0)' : 'inset(0 100% 0 0)',
                    transform: entered ? 'scale(1)' : 'scale(0.92)',
                    transition:
                      'clip-path 380ms cubic-bezier(0.23, 1, 0.32, 1), opacity 260ms cubic-bezier(0.23, 1, 0.32, 1), transform 380ms cubic-bezier(0.23, 1, 0.32, 1)',
                    transitionDelay: entered ? `${baseDelay + 80}ms` : '0ms',
                  }
            }
          >
            <Icon
              name={iconName}
              size={26}
              className="text-lime-600 dark:text-[#c6f135]"
            />
          </span>
          <span
            aria-hidden="true"
            className={cn(
              'font-display text-6xl sm:text-7xl font-bold leading-none tracking-tight text-zinc-900/[0.06] dark:text-white/[0.06] select-none',
              !reduced && 'transition-[opacity,transform] duration-[420ms] ease-[cubic-bezier(0.23,1,0.32,1)]',
              !reduced && (entered ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-5')
            )}
            style={reduced ? undefined : { transitionDelay: entered ? `${baseDelay + 110}ms` : '0ms' }}
          >
            {String(index + 1).padStart(2, '0')}
          </span>
        </div>
        <div className="space-y-1.5">
          <span className="cs-decision-title block font-bold text-base sm:text-lg text-zinc-900 dark:text-white leading-snug">
            {title}
          </span>
          <span className="block text-sm text-zinc-600 dark:text-zinc-400 leading-snug">
            {line}
          </span>
        </div>
      </button>
    </li>
  );
};

export const DecisionsChapter = () => {
  const d = csData.decisions;
  const blip = useBlip();
  const reduced = usePrefersReducedMotion();
  const sectionRef = useRef(null);
  const gridInView = useInView(sectionRef, { threshold: 0.05, once: false });

  const mouseX = useMotionValue(-SPOTLIGHT_SIZE);
  const mouseY = useMotionValue(-SPOTLIGHT_SIZE);
  const spotX = useSpring(mouseX, { stiffness: 250, damping: 30, mass: 0.6 });
  const spotY = useSpring(mouseY, { stiffness: 250, damping: 30, mass: 0.6 });
  const spotOpacity = useSpring(0, { stiffness: 300, damping: 35 });

  const spotBackground = useMotionTemplate`radial-gradient(${SPOTLIGHT_SIZE}px circle at ${spotX}px ${spotY}px, rgba(255, 255, 255, 0.06), rgba(255, 255, 255, 0.015) 45%, transparent 72%)`;

  const resetSpotlight = useCallback(
    (reason = 'leave') => {
      if (reduced) return;
      if (reason === 'enter') {
        spotOpacity.set(1);
        return;
      }
      spotOpacity.set(0);
      if (reason === 'init') {
        mouseX.set(-SPOTLIGHT_SIZE);
        mouseY.set(-SPOTLIGHT_SIZE);
      }
    },
    [mouseX, mouseY, reduced, spotOpacity]
  );

  const handlePointerMove = useCallback(
    (e) => {
      if (reduced) return;
      const el = e.currentTarget;
      const rect = el.getBoundingClientRect();
      const sx = rect.width ? el.offsetWidth / rect.width : 1;
      const sy = rect.height ? el.offsetHeight / rect.height : 1;
      mouseX.set((e.clientX - rect.left) * sx);
      mouseY.set((e.clientY - rect.top) * sy);
    },
    [mouseX, mouseY, reduced]
  );

  useEffect(() => {
    resetSpotlight('init');
  }, [resetSpotlight]);

  useEffect(() => {
    if (reduced) return undefined;
    const handleGlobalPointerOut = (e) => {
      if (!e.relatedTarget) resetSpotlight('global');
    };
    const handleBlur = () => resetSpotlight('global');
    const handleVisibility = () => {
      if (document.visibilityState !== 'visible') resetSpotlight('global');
    };

    window.addEventListener('pointerout', handleGlobalPointerOut);
    window.addEventListener('blur', handleBlur);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('pointerout', handleGlobalPointerOut);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [reduced, resetSpotlight]);

  return (
    <section
      id="cs-decisions"
      ref={sectionRef}
      className="py-20 sm:py-28 border-b border-zinc-200 dark:border-zinc-800 space-y-10"
    >
      <style>{`
        .cs-decision-title {
          transition: transform 200ms cubic-bezier(0.23, 1, 0.32, 1);
        }
        @media (hover: hover) and (pointer: fine) {
          .cs-decision-btn:hover .cs-decision-title,
          .cs-decision-btn:focus-visible .cs-decision-title {
            transform: translateY(-3px);
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .cs-decision-title {
            transition: none !important;
            transform: none !important;
          }
        }
      `}</style>
      <ChapterHead kicker={d.kicker} title={d.title} />

      <div
        className="relative isolate overflow-hidden border-y border-zinc-200 dark:border-white/10"
        onPointerMove={handlePointerMove}
        onPointerEnter={() => resetSpotlight('enter')}
        onPointerLeave={() => resetSpotlight('leave')}
      >
        {!reduced && (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10"
            style={{
              background: spotBackground,
              opacity: spotOpacity,
            }}
          />
        )}

        <ul className="relative z-20 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {d.items.map(([ic, title, line], i) => (
            <DecisionCell
              key={title}
              iconName={ic}
              title={title}
              line={line}
              index={i}
              reduced={reduced}
              onBlip={blip}
            />
          ))}
        </ul>
      </div>
    </section>
  );
};

// ---------------------------------------------------------------- (3) FailedChapter
export const FailedChapter = () => {
  const d = csData.failed;
  const reduced = usePrefersReducedMotion();
  const sectionRef = useRef(null);
  const inView = useInView(sectionRef, { threshold: 0.15, once: true });
  const visible = reduced || inView;

  return (
    <section
      id="cs-failed"
      ref={sectionRef}
      className="py-20 sm:py-28 border-b border-zinc-200 dark:border-zinc-800 space-y-10"
    >
      <ChapterHead kicker={d.kicker} title={d.title} />

      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 border-y border-zinc-200 dark:border-white/10">
        {d.items.map(([ic, title, line], i) => (
          <li
            key={title}
            className={cn(
              'flex items-start gap-3 py-5',
              i > 0 && 'border-t border-zinc-200 dark:border-white/10',
              i === 1 && 'sm:border-t-0',
              !reduced && 'transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.23,1,0.32,1)]',
              !reduced && (visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4')
            )}
            style={
              reduced
                ? undefined
                : { transitionDelay: visible ? `${i * 60}ms` : '0ms' }
            }
          >
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-zinc-200 dark:bg-zinc-800/80 text-zinc-600 dark:text-zinc-300 ring-1 ring-zinc-300/80 dark:ring-white/10 mt-0.5">
              <Icon name={ic} size={15} />
            </span>
            <div className="flex-1 min-w-0">
              <p className="font-bold text-zinc-900 dark:text-white leading-snug">{title}</p>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-snug mt-0.5">
                {line}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
};

// ---------------------------------------------------------------- (4) OutcomeChapter
const DRUM_ROWS = [
  'Kick',
  'Snare',
  'Closed hat',
  'Open hat',
  'Ride',
  'Crash',
];
const LEVEL_LABELS = ['Soft', 'Med', 'Loud', 'Hard'];
const LEVEL_GAINS = [0.05, 0.13, 0.26, 0.46];

let drumCtx = null;
let noiseBuf = null;

const getDrumAudio = () => {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!drumCtx) drumCtx = new Ctx();
  if (drumCtx.state === 'suspended') drumCtx.resume();
  if (!noiseBuf) {
    const len = Math.floor(drumCtx.sampleRate * 0.5);
    noiseBuf = drumCtx.createBuffer(1, len, drumCtx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  }
  return { ctx: drumCtx, noise: noiseBuf };
};

const playDrumHit = (drumIdx, levelIdx, takeIdx) => {
  try {
    const audio = getDrumAudio();
    if (!audio) return;
    const { ctx, noise } = audio;
    const t = ctx.currentTime;
    const vol = LEVEL_GAINS[levelIdx] ?? 0.2;
    const takeVar = takeIdx === 1 ? 1.04 : 0.97;

    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const filter = ctx.createBiquadFilter();
    const noiseGain = ctx.createGain();

    if (drumIdx === 0) {
      // Kick
      osc.type = 'sine';
      osc.frequency.setValueAtTime(145 * takeVar, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.13);
      oscGain.gain.setValueAtTime(vol * 1.15, t);
      oscGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1200, t);
      noiseGain.gain.setValueAtTime(vol * 0.25, t);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.025);
    } else if (drumIdx === 1) {
      // Snare
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(195 * takeVar, t);
      osc.frequency.exponentialRampToValueAtTime(105, t + 0.09);
      oscGain.gain.setValueAtTime(vol * 0.65, t);
      oscGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2200 * takeVar, t);
      filter.Q.setValueAtTime(0.9, t);
      noiseGain.gain.setValueAtTime(vol * 0.85, t);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    } else if (drumIdx === 2) {
      // Closed hat
      osc.type = 'square';
      osc.frequency.setValueAtTime(3400 * takeVar, t);
      oscGain.gain.setValueAtTime(vol * 0.12, t);
      oscGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);

      filter.type = 'highpass';
      filter.frequency.setValueAtTime(6800, t);
      noiseGain.gain.setValueAtTime(vol * 0.7, t);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    } else if (drumIdx === 3) {
      // Open hat
      osc.type = 'square';
      osc.frequency.setValueAtTime(3100 * takeVar, t);
      oscGain.gain.setValueAtTime(vol * 0.12, t);
      oscGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);

      filter.type = 'highpass';
      filter.frequency.setValueAtTime(5400, t);
      noiseGain.gain.setValueAtTime(vol * 0.75, t);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    } else if (drumIdx === 4) {
      // Ride
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(2600 * takeVar, t);
      oscGain.gain.setValueAtTime(vol * 0.24, t);
      oscGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(4800 * takeVar, t);
      filter.Q.setValueAtTime(1.4, t);
      noiseGain.gain.setValueAtTime(vol * 0.6, t);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    } else {
      // Crash
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1850 * takeVar, t);
      oscGain.gain.setValueAtTime(vol * 0.14, t);
      oscGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);

      filter.type = 'highpass';
      filter.frequency.setValueAtTime(2800, t);
      noiseGain.gain.setValueAtTime(vol * 0.85, t);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    }

    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    src.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);

    osc.start(t);
    osc.stop(t + 0.48);
    src.start(t);
    src.stop(t + 0.48);
  } catch (e) {
    /* silent fallback when audio is unavailable */
  }
};

const CountStat = ({ target, active, reduced }) => {
  const num = Number.parseInt(target, 10);
  const isNumeric = Number.isFinite(num);
  const [val, setVal] = useState(reduced || !isNumeric ? num : 0);

  useEffect(() => {
    if (!isNumeric) return undefined;
    if (reduced) {
      setVal(num);
      return undefined;
    }
    if (!active) {
      setVal(0);
      return undefined;
    }
    let raf = 0;
    const start = performance.now();
    const dur = 750;
    const step = (now) => {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      setVal(Math.round(num * eased));
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [active, isNumeric, num, reduced]);

  return isNumeric ? val : target;
};

const DrumFilesGrid = ({ reduced }) => {
  const soundOn = useContext(SoundCtx);
  const [takes, setTakes] = useState(() =>
    DRUM_ROWS.map(() => [0, 0, 0, 0])
  );
  const [litKey, setLitKey] = useState(null);
  const flashTimer = useRef(0);

  useEffect(() => () => clearTimeout(flashTimer.current), []);

  const handlePad = (r, c) => {
    const nextTake = takes[r][c] === 0 ? 1 : 0;
    setTakes((prev) =>
      prev.map((row, ri) =>
        ri === r ? row.map((v, ci) => (ci === c ? nextTake : v)) : row
      )
    );
    const key = `${r}-${c}`;
    setLitKey(key);
    clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => {
      setLitKey((cur) => (cur === key ? null : cur));
    }, 220);

    if (soundOn) playDrumHit(r, c, nextTake);
  };

  return (
    <div className="rounded-xl bg-[#0e0e10] ring-1 ring-white/10 p-5 sm:p-6 space-y-4 select-none">
      <div className="grid grid-cols-[88px_1fr] sm:grid-cols-[104px_1fr] items-center gap-3">
        <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
          Drum
        </span>
        <div className="grid grid-cols-4 gap-2 text-center">
          {LEVEL_LABELS.map((lvl) => (
            <span
              key={lvl}
              className="font-mono text-[10px] uppercase tracking-widest text-zinc-500"
            >
              {lvl}
            </span>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        {DRUM_ROWS.map((rowLabel, r) => (
          <div
            key={rowLabel}
            className="grid grid-cols-[88px_1fr] sm:grid-cols-[104px_1fr] items-center gap-3"
          >
            <span className="font-mono text-xs text-zinc-300 truncate">
              {rowLabel}
            </span>
            <div className="grid grid-cols-4 gap-2">
              {LEVEL_LABELS.map((lvl, c) => {
                const isLit = litKey === `${r}-${c}`;
                const activeTake = takes[r][c];
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => handlePad(r, c)}
                    aria-label={`${rowLabel}, ${lvl} hit, take ${activeTake + 1}`}
                    className={`h-9 rounded-lg ring-1 flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c6f135] ${
                      reduced
                        ? ''
                        : 'transition-[background-color,box-shadow,transform] duration-150 active:scale-95'
                    } ${
                      isLit
                        ? 'bg-[#c6f135] ring-[#c6f135] shadow-[0_0_16px_rgba(198,241,53,0.35)]'
                        : 'bg-[#18181b] ring-white/10 hover:ring-white/25 hover:bg-[#1f1f24]'
                    }`}
                  >
                    {[0, 1].map((takeDot) => {
                      const dotOn = activeTake === takeDot;
                      return (
                        <span
                          key={takeDot}
                          aria-hidden="true"
                          className={`h-2 w-2 rounded-full ${
                            isLit
                              ? dotOn
                                ? 'bg-black'
                                : 'bg-black/25'
                              : dotOn
                                ? 'bg-[#c6f135]'
                                : 'bg-white/20'
                          }`}
                        />
                      );
                    })}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <p className="font-mono text-[11px] text-zinc-400 pt-1">
        Press the pads. Soft hits play softer.
      </p>
    </div>
  );
};

export const OutcomeChapter = ({ onBack }) => {
  const d = csData.outcome;
  const reduced = usePrefersReducedMotion();
  const statsRef = useRef(null);
  const statsSeen = useInView(statsRef, { threshold: 0.25, once: true });

  const btnBase =
    'h-11 rounded-full inline-flex items-center justify-center gap-2 px-5 font-mono text-[12px] font-bold uppercase tracking-wider focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c6f135] focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#0C0C0E] ' +
    (reduced
      ? ''
      : 'transition-[background-color,border-color,color,transform,filter] duration-200 ease-out');

  const mailHref = `mailto:${designerProfile.email}?subject=${encodeURIComponent(
    'Composi project page'
  )}`;

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      window.location.hash = '';
    }
  };

  return (
    <section id="cs-outcome" className="py-20 sm:py-28 space-y-12">
      <ChapterHead kicker={d.kicker} title={d.title} lead={d.lead} />

      <dl
        ref={statsRef}
        className="grid grid-cols-2 sm:grid-cols-4 gap-6 border-y border-zinc-200 dark:border-zinc-800 py-8"
      >
        {d.facts.map(([num, label]) => {
          const isDrumStat = label.toLowerCase().includes('drum');
          return (
            <div key={label}>
              <dt className="font-display text-4xl sm:text-5xl font-bold tabular-nums text-zinc-900 dark:text-white">
                <CountStat target={num} active={statsSeen} reduced={reduced} />
              </dt>
              <dd className="font-mono text-[11px] uppercase tracking-widest text-zinc-500 mt-1">
                {label}
              </dd>
              {isDrumStat && (
                <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-snug mt-2">
                  {d.drumNote}
                </p>
              )}
            </div>
          );
        })}
      </dl>

      <DrumFilesGrid reduced={reduced} />

      <div className="grid md:grid-cols-2 gap-10">
        <ul className="space-y-2.5">
          {d.shipped.map((s) => (
            <li
              key={s}
              className="flex items-center gap-2.5 text-zinc-800 dark:text-zinc-100"
            >
              <span
                aria-hidden="true"
                className="h-2 w-2 shrink-0 rounded-[2px] bg-[#c6f135]"
              />
              <span>{s}</span>
            </li>
          ))}
        </ul>
        <ul className="space-y-2.5 text-zinc-500 dark:text-zinc-400 italic">
          {d.lessons.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-2">
        <a
          href={csData.liveUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={`${btnBase} bg-[#c6f135] text-black hover:brightness-110 active:translate-y-px`}
        >
          <span>Open Composi live</span>
          <Icon name="ArrowSquareOut" size={15} weight="bold" />
        </a>

        <a
          href={mailHref}
          className={`${btnBase} border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 hover:border-lime-600 dark:hover:border-[#c6f135] hover:text-lime-700 dark:hover:text-[#c6f135]`}
        >
          <Icon name="EnvelopeSimple" size={15} weight="bold" />
          <span>Email me about Composi</span>
        </a>

        <button
          type="button"
          onClick={handleBack}
          className={`${btnBase} text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/5`}
        >
          <Icon name="ArrowLeft" size={15} weight="bold" />
          <span>See more projects</span>
        </button>
      </div>
    </section>
  );
};
