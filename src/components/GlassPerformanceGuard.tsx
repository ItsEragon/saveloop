"use client";

import { useEffect } from "react";
import { GLASS_LITE_AUTO_KEY, GLASS_LITE_KEY } from "@/lib/glassAppearance";

/**
 * Last-resort Android safety net: if the full glass engine still drops frames
 * during the first interactions, remember a Lite preference and reload once.
 */
export default function GlassPerformanceGuard() {
  useEffect(() => {
    const root = document.documentElement;
    if (root.dataset.glassLite === "true") return undefined;
    if (!/Android/i.test(navigator.userAgent || "")) return undefined;
    try {
      if (localStorage.getItem(GLASS_LITE_KEY) === "0") return undefined;
      if (localStorage.getItem(GLASS_LITE_AUTO_KEY) === "1") return undefined;
    } catch {
      return undefined;
    }

    let active = false;
    let raf = 0;
    let stopTimer = 0;
    let last = 0;
    let slowFrames = 0;
    let triggered = false;

    const stop = () => {
      active = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
    };

    const tick = (now: number) => {
      if (!active) return;
      if (last) {
        const delta = now - last;
        if (delta > 70) slowFrames += 1;
        if (slowFrames >= 3 || delta > 250) {
          triggered = true;
          try {
            localStorage.setItem(GLASS_LITE_AUTO_KEY, "1");
          } catch {
            // Ignore storage failure; reload still applies the heuristic.
          }
          stop();
          window.location.reload();
          return;
        }
      }
      last = now;
      raf = requestAnimationFrame(tick);
    };

    const begin = () => {
      if (triggered) return;
      if (!active) {
        active = true;
        slowFrames = 0;
        last = 0;
        raf = requestAnimationFrame(tick);
      }
      window.clearTimeout(stopTimer);
      stopTimer = window.setTimeout(stop, 900);
    };

    const options = { passive: true };
    let armed = false;
    const arm = window.setTimeout(() => {
      armed = true;
      window.addEventListener("scroll", begin, options);
      window.addEventListener("touchmove", begin, options);
      window.addEventListener("pointermove", begin, options);
      window.addEventListener("keydown", begin, options);
    }, 1500);

    const expire = window.setTimeout(() => {
      window.clearTimeout(arm);
      window.removeEventListener("scroll", begin);
      window.removeEventListener("touchmove", begin);
      window.removeEventListener("pointermove", begin);
      window.removeEventListener("keydown", begin);
      stop();
    }, 30000);

    return () => {
      window.clearTimeout(arm);
      window.clearTimeout(expire);
      window.clearTimeout(stopTimer);
      if (armed) {
        window.removeEventListener("scroll", begin);
        window.removeEventListener("touchmove", begin);
        window.removeEventListener("pointermove", begin);
        window.removeEventListener("keydown", begin);
      }
      stop();
    };
  }, []);

  return null;
}
