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
  useLensLight,
  type LensMaps,
  type LensOptics,
  type LensScale,
} from "@/lib/lens";

const PILL_BEZEL = 0.413;
const PILL_PEAK = 0.3196;
// The lens shows a refracted copy of the tab row, so the live labels can sit
// inside the glass instead of above it.
const LIFT_HEIGHT = 14;
const LIFT_EXTRA_WIDTH = 18;
const BAR_LIFT_SCALE = 0.05;
const LIFT_HANG_MS = 180;
const LIFT_FILTER_REGION = { x: "-80%", y: "-120%", width: "260%", height: "340%" };
const PILL_OPTICS: Required<LensOptics> = { curvature: 0.2, dispersion: 0.16 };
const REST_FILL = 0.35;
const LIFT_FILL = 0.04;
const REST_TINT = 0.9;
const LIFT_TINT = 0.1;
const REST_LENS = 0.06;
const LIFT_LENS = 1.15;
const STRETCH_MAX = 0.09;
const STRETCH_SPEED = 2200;
const PILL_TOP = 3;

const clamp = (value: number, min: number, max: number) =>
  value < min ? min : value > max ? max : value;

export interface GlassTabPillHandle {
  place(x: number, w: number, jump?: boolean): void;
  press(on: boolean): void;
  show(on: boolean): void;
  beginScrub(): void;
  scrubTo(x: number): void;
  endScrub(): void;
}

export interface GlassTabPillProps {
  height?: number;
  lens?: boolean | LensOptics;
  /** Non-interactive copy of the tab row rendered inside the lens. */
  lensContent?: React.ReactNode;
}

const GlassTabPill = React.forwardRef<GlassTabPillHandle, GlassTabPillProps>(
  function GlassTabPill({ height = 44, lens = true, lensContent }, forwarded) {
    const optics = resolveLens(lens, PILL_OPTICS);
    const enabled = optics !== null;
    const curvature = optics?.curvature ?? 0;
    const dispersion = optics?.dispersion ?? 0;
    const lightAngle = useLensLight();
    const filterId = `lq-tabpill-${React.useId().replace(/[^a-zA-Z0-9]/g, "")}`;
    const elementRef = React.useRef<HTMLSpanElement | null>(null);
    const tintRef = React.useRef<HTMLSpanElement | null>(null);
    const specularRef = React.useRef<HTMLSpanElement | null>(null);
    const copyRef = React.useRef<HTMLSpanElement | null>(null);
    const scaleRef = React.useRef<LensScale | null>(null);
    const liftedRef = React.useRef(false);
    const hangRef = React.useRef<number | null>(null);
    const [maps, setMaps] = React.useState<LensMaps | null>(null);
    const [width, setWidth] = React.useState(0);

    const engine = React.useRef({
      x: spring(520, 40),
      w: spring(520, 40),
      lift: spring(820, 56),
      visible: spring(900, 46),
      stretch: spring(520, 44),
      placed: false,
    }).current;

    const clearHang = React.useCallback(() => {
      if (hangRef.current !== null) {
        window.clearTimeout(hangRef.current);
        hangRef.current = null;
      }
    }, []);

    const paint = React.useCallback(() => {
      const { x, w, lift, visible, stretch } = engine;
      const el = elementRef.current;
      stretch.target = Math.min(Math.abs(x.velocity) / STRETCH_SPEED, STRETCH_MAX);
      if (el) {
        const s = stretch.value;
        const lifted = lift.target > 0.5 || lift.value > 0.012;
        const t = lifted ? lift.value : 0;
        const sx = (1 + (LIFT_EXTRA_WIDTH * t) / Math.max(w.value, 1)) * (1 + s);
        const sy = (1 + (LIFT_HEIGHT * t) / height) * (1 - s * 0.45);
        el.style.translate = `${x.value}px 0`;
        el.style.width = `${w.value}px`;
        el.style.scale = `${sx} ${sy}`;
        el.style.opacity = `${visible.value}`;
        const fill = clamp(lerp(REST_FILL, LIFT_FILL, t), 0, 1);
        el.style.backgroundColor = `color-mix(in srgb, var(--lq-highlight) ${fill * 100}%, transparent)`;
        el.style.boxShadow =
          t > 0.001 ? `0 ${6 * t}px ${12 * t}px -3px rgba(0, 0, 0, ${0.32 * t})` : "none";

        if (lifted !== liftedRef.current) {
          liftedRef.current = lifted;
          el.setAttribute("data-lifted", lifted ? "true" : "false");
          el.style.zIndex = lifted ? "20" : "0";
        }

        // Lift the whole groove with the pill: scale about the track's centre
        // and brighten its material through --bar-lift.
        const wrapper = el.parentElement?.parentElement;
        if (wrapper) {
          wrapper.style.scale = `${1 + BAR_LIFT_SCALE * t}`;
          wrapper.style.setProperty("--bar-lift", `${clamp(t, 0, 1)}`);
        }

        // Cancel the pill's own transform on the copied row so the lens bends
        // the row in place instead of zooming it with the lens box.
        if (copyRef.current) {
          const t0x = x.value + w.value / 2 - sx * (w.value / 2);
          const t0y = PILL_TOP + height / 2 - sy * (height / 2);
          copyRef.current.style.transform = `translate(${-t0x / sx}px, ${-t0y / sy}px) scale(${1 / sx}, ${1 / sy})`;
        }
      }
      const liftAmount = clamp(lift.target > 0.5 || lift.value > 0.012 ? lift.value : 0, 0, 1);
      if (tintRef.current) {
        tintRef.current.style.opacity = `${lerp(REST_TINT, LIFT_TINT, liftAmount)}`;
      }
      if (specularRef.current) {
        specularRef.current.style.opacity = `${liftAmount}`;
      }
      scaleRef.current?.set(PILL_PEAK * height * lerp(REST_LENS, LIFT_LENS, liftAmount));
    }, [engine, height]);

    const paintRef = React.useRef(paint);
    paintRef.current = paint;
    const loopRef = React.useRef<ReturnType<typeof createSpringLoop> | null>(null);
    loopRef.current ??= createSpringLoop(
      [engine.x, engine.w, engine.lift, engine.visible, engine.stretch],
      () => paintRef.current(),
    );
    const loop = loopRef.current;

    React.useEffect(() => {
      if (!enabled || width === 0) return;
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
        clearHang();
      };
    }, [clearHang, loop]);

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
          clearHang();
          if (on) {
            loop.settle(engine.lift, 1);
            return;
          }
          // Keep the lens lifted briefly so a quick tap still forms the bubble.
          hangRef.current = window.setTimeout(() => {
            hangRef.current = null;
            loop.settle(engine.lift, 0);
          }, LIFT_HANG_MS);
        },
        show(on) {
          loop.settle(engine.visible, on ? 1 : 0);
        },
        beginScrub() {
          // iOS 27-like finger follow: omega 32, zeta 0.9 -> slight attached lag.
          engine.x.stiffness = 1024;
          engine.x.damping = 58;
          engine.w.stiffness = 1024;
          engine.w.damping = 58;
          loop.wake();
        },
        scrubTo(x) {
          loop.settle(engine.x, x);
        },
        endScrub() {
          engine.x.stiffness = 520;
          engine.x.damping = 40;
          engine.w.stiffness = 520;
          engine.w.damping = 40;
        },
      }),
      [clearHang, engine, loop, paint],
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
            region={LIFT_FILTER_REGION}
          />
        )}
        <span
          ref={elementRef}
          aria-hidden="true"
          data-glass-tab-pill=""
          data-lifted="false"
          style={{
            height,
            borderRadius: height / 2,
            opacity: 0,
          }}
          className="glass-tab-pill pointer-events-none absolute top-[3px] left-0 z-0 origin-center will-change-transform"
        >
          <span
            aria-hidden="true"
            className="glass-tab-lens pointer-events-none absolute inset-0 overflow-hidden opacity-0"
            style={{ borderRadius: height / 2 }}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={maps ? { filter: `url(#${filterId})` } : undefined}
            >
              {/* shortcut: opaque groove composite; revisit if tabs sit over strongly tinted glass. */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute"
                style={{ inset: -80, background: "var(--lq-track-solid)" }}
              />
              <span
                ref={copyRef}
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-0 origin-top-left"
              >
                {lensContent}
              </span>
            </span>
          </span>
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
          <span
            ref={specularRef}
            aria-hidden="true"
            style={{
              opacity: 0,
              background:
                "radial-gradient(120% 90% at 28% 0%, color-mix(in srgb, var(--lq-rim-hi) 72%, transparent), transparent 58%), linear-gradient(180deg, transparent 55%, color-mix(in srgb, var(--lq-rim-lo) 70%, transparent) 100%)",
            }}
            className="pointer-events-none absolute inset-0 z-[3] rounded-full"
          />
        </span>
      </>
    );
  },
);

export default GlassTabPill;
