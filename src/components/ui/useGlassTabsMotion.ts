"use client";

import { useEffect, useRef, type RefObject } from "react";
import { drawAround, drawDom } from "@/components/liquid-glass/dom-snapshot";
import {
  getGlassEngine,
  rgbCss,
  settled,
  surfaceColorOf,
  type GlassView,
  type Rgb,
} from "@/components/liquid-glass/engine";
import { paintOptions } from "@/components/liquid-glass/glass-lens";
import { stretchGlass } from "@/components/liquid-glass/glass-layer";
import { faceOf } from "@/components/liquid-glass/glass-surface";
import {
  createTabBarMotion,
  TAB_BAR,
  type TabBarFrame,
  type TabBarSize,
} from "@/components/liquid-glass/glass-tab-bar-motion";

// The vendored GlassTabBar is fixed to 62px icon + label tabs. These mirror its lens
// geometry so the compact, icon-less GlassTabs uses the exact same motion and lens.
const PILL_INSET = 3;
const STRETCH = 0.18;
const ROOM = 40;
const PAD = { x: 32, top: 20, bottom: 44 };
const COVERS = 0.25;
const SHADE = (80 * 1.35) / 120;

/**
 * Drives the GlassTabs selection pill with the bottom GlassTabBar's physics
 * (`createTabBarMotion`) and its kit-engine lifted lens. Outside the lifted state the
 * pill is the plain CSS glass pill, so no canvas/engine work runs at rest.
 */
export function useGlassTabsMotion({
  hostRef,
  pillRef,
  canvasRef,
  selectedIndex,
  count,
  onCommit,
}: {
  hostRef: RefObject<HTMLDivElement | null>;
  pillRef: RefObject<HTMLSpanElement | null>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  selectedIndex: number;
  count: number;
  onCommit?: (index: number) => void;
}) {
  const gestureRef = useRef(false);
  const selectRef = useRef<((index: number) => void) | null>(null);
  const onCommitRef = useRef(onCommit);

  useEffect(() => {
    onCommitRef.current = onCommit;
  }, [onCommit]);

  useEffect(() => {
    selectRef.current?.(selectedIndex);
  }, [selectedIndex]);

  useEffect(() => {
    const host = hostRef.current;
    const pill = pillRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!host || !pill || !canvas || !ctx) return;
    const engine = getGlassEngine();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const reducedTransparency = window.matchMedia("(prefers-reduced-transparency: reduce)");
    const forcedColors = window.matchMedia("(forced-colors: active)");

    const canLens = () =>
      !reduced.matches &&
      !reducedTransparency.matches &&
      !forcedColors.matches &&
      document.documentElement.dataset.glassSolid !== "true";

    const tabs = () => [...host.querySelectorAll<HTMLElement>('[role="tab"]')];
    const chosen = () => tabs().findIndex((el) => el.getAttribute("aria-selected") === "true");
    const measure = (): TabBarSize => ({
      w: host.offsetWidth,
      h: host.offsetHeight,
      slots: tabs().map((el) => ({
        x: el.offsetLeft + el.offsetWidth / 2,
        w: el.offsetWidth,
        off: el.matches(':disabled, [aria-disabled="true"]'),
      })),
    });

    const syncTone = () => {
      host.dataset.glassTone = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
    };
    syncTone();
    const themeObserver = new MutationObserver(syncTone);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    let size = measure();
    const motion = createTabBarMotion(size, Math.max(0, chosen()));
    let now: TabBarFrame | null = null;
    let stopDriving: (() => void) | null = null;
    let lost = false;
    let view: GlassView | null = null;

    const placeAtRest = (index: number) => {
      const slot = size.slots[index] ?? size.slots[0];
      if (!slot) return;
      const height = size.h - 2 * PILL_INSET;
      pill.style.left = `${(slot.x - slot.w / 2).toFixed(2)}px`;
      pill.style.right = "auto";
      pill.style.top = `${PILL_INSET}px`;
      pill.style.bottom = "auto";
      pill.style.width = `${slot.w.toFixed(2)}px`;
      pill.style.height = `${height.toFixed(2)}px`;
      pill.style.opacity = "1";
      canvas.style.opacity = "0";
      host.style.translate = "";
      host.style.scale = "";
      stretchGlass(host, 1, 1, STRETCH);
      host.style.removeProperty("--bar-lift");
      delete host.dataset.glassMoving;
    };

    const stop = () => {
      stopDriving?.();
      stopDriving = null;
      now = null;
      placeAtRest(motion.selected);
    };

    const pillHeight = (frame: TabBarFrame) =>
      (size.h - 2 * PILL_INSET + frame.lens.grow) * frame.lens.sy;

    // Captured at press, not each frame: the page behind the lens and its labels.
    const page = { canvas: document.createElement("canvas"), stale: true };
    const labels = { canvas: document.createElement("canvas"), stale: true, shown: false };
    let surface: Rgb = [1, 1, 1];
    let pillColor = "";

    const dprNow = () => Math.min(window.devicePixelRatio || 1, 2);
    const fit = (c: HTMLCanvasElement, w: number, h: number) => {
      const dpr = dprNow();
      c.width = Math.max(1, Math.round(w * dpr));
      c.height = Math.max(1, Math.round(h * dpr));
      const x = c.getContext("2d")!;
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      return x;
    };
    const restAt = () => {
      const r = host.getBoundingClientRect();
      return {
        left: r.left + r.width / 2 - (now?.bar.x ?? 0) - size.w / 2,
        top: r.top + r.height / 2 - (now?.bar.y ?? 0) - size.h / 2,
      };
    };
    const again = () => {
      if (view) view.repaint = true;
      engine?.wake();
    };
    const takePage = () => {
      page.stale = false;
      if (!engine) return;
      const s = engine.resolveColor(surfaceColorOf(host.parentElement));
      surface = [s[0], s[1], s[2]];
      const x = PAD.x + ROOM;
      const y = PAD.bottom + ROOM;
      const at = restAt();
      const pc = fit(page.canvas, size.w + 2 * x, size.h + 2 * y);
      pc.fillStyle = rgbCss(surface);
      pc.fillRect(0, 0, size.w + 2 * x, size.h + 2 * y);
      drawDom(pc, document.body, {
        origin: { left: at.left - x, top: at.top - y },
        region: {
          left: at.left - x,
          top: at.top - y,
          right: at.left + size.w + x,
          bottom: at.top + size.h + y,
        },
        skip: (el) => el === host || el.hasAttribute("data-glass-skip"),
        onStale: () => {
          page.stale = true;
          again();
        },
      });
    };
    const takeLabels = () => {
      labels.stale = labels.shown = false;
      const st = getComputedStyle(pill);
      const accent = st.color;
      pillColor = st.backgroundColor;
      const lc = fit(labels.canvas, size.w, size.h);
      const { translate, scale } = host.style;
      host.style.translate = host.style.scale = "";
      paintOptions(lc, null, host, accent, () => accent, () => {
        labels.stale = true;
        again();
      });
      host.style.translate = translate;
      host.style.scale = scale;
    };

    const step = (dt: number) => {
      const frame = motion.step(dt);
      if (!frame.moving) {
        stop();
        return false;
      }
      now = frame;
      const { bar, lens, up } = frame;
      host.style.translate = `${bar.x.toFixed(3)}px ${bar.y.toFixed(3)}px`;
      host.style.scale = `${bar.sx.toFixed(5)} ${bar.sy.toFixed(5)}`;
      stretchGlass(host, bar.sx, bar.sy, STRETCH);
      const h = pillHeight(frame);
      pill.style.left = `${(lens.x - lens.w / 2).toFixed(2)}px`;
      pill.style.right = "auto";
      pill.style.top = `${((size.h - h) / 2).toFixed(2)}px`;
      pill.style.bottom = "auto";
      pill.style.width = `${lens.w.toFixed(2)}px`;
      pill.style.height = `${h.toFixed(2)}px`;
      pill.style.opacity = (1 - up).toFixed(3);
      canvas.style.opacity = Math.min(1, up / COVERS).toFixed(3);
      host.style.setProperty("--bar-lift", up.toFixed(3));
      if (up >= COVERS) host.dataset.glassMoving = "";
      else delete host.dataset.glassMoving;
      return true;
    };
    const run = () => {
      if (!engine) return;
      stopDriving ??= engine.drive(step);
      engine.wake();
    };

    if (engine) {
      view = {
        canvas,
        ctx,
        dirty: false,
        visible: false,
        step: (_, still) => {
          if (still && now) {
            motion.release(false);
            motion.rest(Math.max(0, chosen()));
            stop();
          }
          return !!now;
        },
        lens: () => {
          const frame = now;
          if (!frame || frame.up < 0.002) return null;
          const { bar, lens, up } = frame;
          const h = pillHeight(frame);
          const unit = (size.h - 2 * PILL_INSET) / 80;
          const width = size.w + 2 * PAD.x;
          const height = size.h + PAD.top + PAD.bottom;
          const at = restAt();
          const dark = host.dataset.glassTone === "dark";
          return {
            left: -PAD.x,
            top: -PAD.top,
            width,
            height,
            unit,
            cx: PAD.x + lens.x,
            cy: PAD.top + size.h / 2,
            hx: lens.w / 2,
            hy: h / 2,
            radius: 999,
            bodyX: 0,
            face: faceOf("frosted", lens.w, h, dark),
            bevel: 62 * SHADE,
            shadow: 0.12,
            shadowSoftness: 34 * SHADE,
            shadowOffset: 22 * SHADE,
            cursorLight: true,
            pointerLight: true,
            strength: Math.max(up, 1e-4),
            color: surface,
            surface,
            edgeClear: 0,
            refraction: {
              paint: (back, front, kept) => {
                if (page.stale) takePage();
                if (labels.stale) takeLabels();
                back.translate(PAD.x, PAD.top);
                const { w, h: tall } = size;
                back.save();
                back.translate(w / 2, tall / 2);
                back.scale(1 / bar.sx, 1 / bar.sy);
                back.translate(-w / 2, -tall / 2);
                back.drawImage(
                  page.canvas,
                  -bar.x - PAD.x - ROOM,
                  -bar.y - PAD.bottom - ROOM,
                  w + 2 * (PAD.x + ROOM),
                  tall + 2 * (PAD.bottom + ROOM),
                );
                const glass = host.querySelector<HTMLCanvasElement>(":scope > canvas");
                if (glass && glass !== canvas && glass.width > 1) {
                  back.drawImage(
                    settled(glass),
                    parseFloat(glass.style.left),
                    parseFloat(glass.style.top),
                    parseFloat(glass.style.width),
                    parseFloat(glass.style.height),
                  );
                }
                back.restore();
                if (up < 1) {
                  back.globalAlpha = 1 - up;
                  back.fillStyle = pillColor;
                  back.beginPath();
                  back.roundRect(lens.x - lens.w / 2, (tall - h) / 2, lens.w, h, Math.min(lens.w, h) / 2);
                  back.fill();
                  back.globalAlpha = 1;
                }
                if (kept && labels.shown) return "back";
                labels.shown = true;
                front.translate(PAD.x, PAD.top);
                front.drawImage(labels.canvas, 0, 0, w, tall);
                return undefined;
              },
              refract: 0,
              magnify: 0,
              dispersion: 0,
              tab: {
                lift: Math.max(up, 1e-4),
                size: frame.size,
                zoom: 1 + TAB_BAR.magnify * frame.size,
                dark,
              },
              blurCenter: 0,
              blurEdge: 0,
              frost: 0,
            },
            reflection: {
              height: size.h,
              paint: (around, reach) => {
                drawAround(
                  around,
                  document.body,
                  { left: at.left - PAD.x, top: at.top - PAD.top, width, height },
                  reach,
                  {
                    skip: (el) => el === canvas || el.hasAttribute("data-glass-skip"),
                    onStale: again,
                  },
                );
              },
            },
            screenX: at.left + bar.x + size.w / 2 + (lens.x - size.w / 2) * bar.sx,
            screenY: at.top + bar.y + size.h / 2,
          };
        },
        lost: () => {
          lost = true;
          gestureRef.current = false;
          motion.release(false);
          stop();
        },
      };
    }

    let finger = -1;
    let rest = { left: 0, top: 0 };
    let letGoAt = -Infinity;
    const local = (e: PointerEvent) => ({ x: e.clientX - rest.left, y: e.clientY - rest.top });
    const onMove = (e: PointerEvent) => {
      if (e.pointerId !== finger) return;
      motion.move(local(e));
      run();
    };
    const letGo = () => {
      finger = -1;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerId !== finger) return;
      letGo();
      gestureRef.current = false;
      const chose = e.type === "pointerup";
      const index = motion.release(chose);
      run();
      if (!chose) return;
      letGoAt = performance.now();
      const tab = tabs()[index];
      if (tab && index !== chosen()) {
        // Optimistically mark the committed tab active; the controlled value may arrive
        // many frames later (Next link navigation), so an rAF rollback to the still-stale
        // DOM selection would visibly send the pill back before it moves forward again.
        onCommitRef.current?.(index);
        tab.click();
      }
    };
    const onDown = (e: PointerEvent) => {
      if (!view || !canLens() || lost || e.button !== 0 || finger !== -1 || !view.visible) return;
      if (!now) {
        size = measure();
        motion.layout(size);
        motion.rest(Math.max(0, chosen()));
        placeAtRest(motion.selected);
      }
      rest = restAt();
      page.stale = labels.stale = true;
      if (!motion.press(local(e))) return;
      gestureRef.current = true;
      finger = e.pointerId;
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
      run();
    };
    const onClick = (e: MouseEvent) => {
      if (!e.isTrusted || e.detail === 0 || performance.now() - letGoAt > 500) return;
      e.preventDefault();
      e.stopPropagation();
    };
    const onDragStart = (e: DragEvent) => {
      if (finger !== -1) e.preventDefault();
    };
    const onScroll = () => {
      if (!now) return;
      page.stale = true;
      again();
    };

    host.addEventListener("pointerdown", onDown);
    host.addEventListener("click", onClick, { capture: true });
    host.addEventListener("dragstart", onDragStart);
    window.addEventListener("scroll", onScroll, { passive: true, capture: true });

    if (view && engine) {
      engine.add(view);
      engine.prepare(["tab", "lit"]);
    }
    const io = new IntersectionObserver((entries) => {
      if (!view) return;
      view.visible = entries[entries.length - 1].isIntersecting;
    });
    io.observe(host);
    const ro = new ResizeObserver(() => {
      if (host.offsetWidth === size.w && host.offsetHeight === size.h) return;
      size = measure();
      motion.layout(size);
      page.stale = labels.stale = true;
      if (!now) {
        motion.rest(Math.max(0, chosen()));
        placeAtRest(motion.selected);
      }
    });
    ro.observe(host);

    selectRef.current = (index) => {
      if (index < 0 || motion.held || index === motion.selected) return;
      if (!view || lost || !canLens() || !view.visible) {
        motion.rest(index);
        stop();
        return;
      }
      if (!now) {
        size = measure();
        motion.layout(size);
        motion.rest(motion.selected);
        placeAtRest(motion.selected);
      }
      labels.stale = true;
      motion.select(index);
      run();
    };

    const onModeChange = () => {
      if (!canLens() && now) {
        gestureRef.current = false;
        motion.release(false);
        motion.rest(Math.max(0, chosen()));
        stop();
      }
    };
    reduced.addEventListener("change", onModeChange);
    reducedTransparency.addEventListener("change", onModeChange);
    forcedColors.addEventListener("change", onModeChange);
    const solidObserver = new MutationObserver(onModeChange);
    solidObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-glass-solid"],
    });

    stretchGlass(host, 1, 1, STRETCH);
    placeAtRest(motion.selected);

    return () => {
      letGo();
      gestureRef.current = false;
      stop();
      if (view && engine) engine.remove(view);
      io.disconnect();
      ro.disconnect();
      solidObserver.disconnect();
      reduced.removeEventListener("change", onModeChange);
      reducedTransparency.removeEventListener("change", onModeChange);
      forcedColors.removeEventListener("change", onModeChange);
      themeObserver.disconnect();
      host.removeEventListener("pointerdown", onDown);
      host.removeEventListener("click", onClick, { capture: true });
      host.removeEventListener("dragstart", onDragStart);
      window.removeEventListener("scroll", onScroll, { capture: true });
      selectRef.current = null;
    };
  }, [count, hostRef, pillRef, canvasRef]);

  return { gestureRef };
}
