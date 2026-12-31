"use client";

import * as React from "react";
import {
  buildLensMaps,
  createSpringLoop,
  LensFilter,
  LIP,
  lerp,
  resolveLens,
  spring,
  supportsRefraction,
  useLensLight,
  type LensMaps,
  type LensOptics,
  type LensScale,
} from "@/lib/lens";

const PILL_BEZEL = 0.413;
const PILL_PEAK = 0.3196;
const PRESS_RATIO = 1;
const PILL_OPTICS: Required<LensOptics> = { curvature: 0.2, dispersion: 0.12 };
const REST_FILL = 0.35;
const PRESS_FILL = 0.04;
const REST_TINT = 0.9;
const PRESS_TINT = 0.18;
// TabBar's 0.14 assumes the bar itself is glass; our track is flat, so the
// resting pill keeps a visible lens to read as the old LiquiGlass indicator.
const REST_LENS = 0.35;
// Capped to the existing 50px track (44px pill + 3px inset) so the restored
// GlassTabs geometry never changes.
const PRESS_SCALE = 1.125;
const STRETCH_MAX = 0.2;
const STRETCH_SPEED = 2600;

const clamp = (value: number, min: number, max: number) =>
  value < min ? min : value > max ? max : value;

export interface GlassTabPillHandle {
  place(x: number, w: number, jump?: boolean): void;
  press(on: boolean): void;
  show(on: boolean): void;
}

export interface GlassTabPillProps {
  height?: number;
  lens?: boolean | LensOptics;
}

const GlassTabPill = React.forwardRef<GlassTabPillHandle, GlassTabPillProps>(
  function GlassTabPill({ height = 44, lens = true }, forwarded) {
    const optics = resolveLens(lens, PILL_OPTICS);
    const enabled = optics !== null;
    const curvature = optics?.curvature ?? 0;
    const dispersion = optics?.dispersion ?? 0;
    const lightAngle = useLensLight();
    const filterId = `lq-tabpill-${React.useId().replace(/[^a-zA-Z0-9]/g, "")}`;
    const elementRef = React.useRef<HTMLSpanElement | null>(null);
    const tintRef = React.useRef<HTMLSpanElement | null>(null);
    const scaleRef = React.useRef<LensScale | null>(null);
    const [maps, setMaps] = React.useState<LensMaps | null>(null);
    const [width, setWidth] = React.useState(0);

    const engine = React.useRef({
      x: spring(520, 40),
      w: spring(520, 40),
      press: spring(900, 46),
      visible: spring(900, 46),
      stretch: spring(520, 44),
      placed: false,
    }).current;

    const paint = React.useCallback(() => {
      const { x, w, press, visible, stretch } = engine;
      const el = elementRef.current;
      stretch.target = Math.min(Math.abs(x.velocity) / STRETCH_SPEED, STRETCH_MAX);
      if (el) {
        const s = stretch.value;
        const swell = lerp(1, PRESS_SCALE, press.value);
        el.style.translate = `${x.value}px 0`;
        el.style.width = `${w.value}px`;
        el.style.scale = `${(1 + s) * swell} ${(1 - s * 0.45) * swell}`;
        el.style.opacity = `${visible.value}`;
        const fill = clamp(lerp(REST_FILL, PRESS_FILL, press.value), 0, 1);
        el.style.backgroundColor = `color-mix(in srgb, var(--lq-highlight) ${fill * 100}%, transparent)`;
      }
      if (tintRef.current) {
        tintRef.current.style.opacity = `${clamp(lerp(REST_TINT, PRESS_TINT, press.value), 0, 1)}`;
      }
      scaleRef.current?.set(PILL_PEAK * height * lerp(REST_LENS, PRESS_RATIO, press.value));
    }, [engine, height]);

    const paintRef = React.useRef(paint);
    paintRef.current = paint;
    const loopRef = React.useRef<ReturnType<typeof createSpringLoop> | null>(null);
    loopRef.current ??= createSpringLoop(
      [engine.x, engine.w, engine.press, engine.visible, engine.stretch],
      () => paintRef.current(),
    );
    const loop = loopRef.current;

    React.useEffect(() => {
      if (!enabled || width === 0 || !supportsRefraction()) return;
      setMaps(
        buildLensMaps({
          width,
          height,
          radius: height / 2,
          bezel: PILL_BEZEL * (height / 2),
          surface: LIP,
          curvature,
          lightAngle,
          dpr: Math.min(window.devicePixelRatio || 1, 3),
        }),
      );
    }, [curvature, enabled, height, lightAngle, width]);

    React.useEffect(() => {
      const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
      loop.reduced = motion.matches;
      const onMotion = () => (loop.reduced = motion.matches);
      motion.addEventListener("change", onMotion);
      return () => {
        motion.removeEventListener("change", onMotion);
        loop.stop();
      };
    }, [loop]);

    React.useImperativeHandle(
      forwarded,
      () => ({
        place(x, w, jump) {
          if (
            !jump &&
            engine.placed &&
            Math.abs(engine.x.target - x) < 0.5 &&
            Math.abs(engine.w.target - w) < 0.5
          ) {
            return;
          }
          setWidth(w);
          if (jump || !engine.placed) {
            engine.placed = true;
            engine.x.value = engine.x.target = x;
            engine.w.value = engine.w.target = w;
            paint();
            return;
          }
          loop.settle(engine.x, x);
          loop.settle(engine.w, w);
        },
        press(on) {
          loop.settle(engine.press, on ? 1 : 0);
        },
        show(on) {
          loop.settle(engine.visible, on ? 1 : 0);
        },
      }),
      [engine, loop, paint],
    );

    return (
      <>
        {maps && (
          <LensFilter
            id={filterId}
            maps={maps}
            width={width}
            height={height}
            scale={PILL_PEAK * height * REST_LENS}
            blur={0}
            specularOpacity={0.42}
            specularSaturation={5}
            dispersion={dispersion}
            scaleRef={scaleRef}
          />
        )}
        <span
          ref={elementRef}
          aria-hidden="true"
          data-glass-tab-pill=""
          style={{
            height,
            borderRadius: height / 2,
            opacity: 0,
            ...(maps
              ? {
                  backdropFilter: `var(--lens-filter-override, url(#${filterId}) blur(6.88px) saturate(1.65))`,
                  WebkitBackdropFilter: `var(--lens-filter-override, url(#${filterId}) blur(6.88px) saturate(1.65))`,
                }
              : {
                  backdropFilter: "var(--lens-filter-override, blur(6.88px) saturate(1.65))",
                  WebkitBackdropFilter: "var(--lens-filter-override, blur(6.88px) saturate(1.65))",
                }),
          }}
          className="pointer-events-none absolute top-[3px] left-0 z-0"
        >
          <span
            ref={tintRef}
            aria-hidden="true"
            style={{
              background: "linear-gradient(135deg, var(--lq-tint), var(--lq-tint-deep))",
              opacity: REST_TINT,
            }}
            className="pointer-events-none absolute inset-0 z-[1] rounded-full"
          />
          <span
            aria-hidden="true"
            style={{
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--lq-rim-hi) 26%, transparent) 0%, transparent 46%, color-mix(in srgb, var(--lq-rim-lo) 28%, transparent) 100%)",
              boxShadow:
                "inset 0 1px 1px var(--lq-rim-hi), inset 1px 0 1px 0.5px color-mix(in srgb, var(--lq-rim-hi) 60%, transparent), inset -1px -1px 1px var(--lq-rim-lo)",
            }}
            className="pointer-events-none absolute inset-0 z-[2] rounded-full"
          />
        </span>
      </>
    );
  },
);

export default GlassTabPill;
