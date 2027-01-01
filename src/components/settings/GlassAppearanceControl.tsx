"use client";

import { useEffect, useRef, useState } from "react";
import RangeSlider from "@/components/liquid-glass/controls/RangeSlider";
import Switch from "@/components/liquid-glass/controls/Switch";
import {
  clampGlassTint,
  GLASS_LITE_AUTO_KEY,
  GLASS_LITE_KEY,
  GLASS_SOLID_KEY,
  GLASS_TINT_DEFAULT,
  GLASS_TINT_KEY,
  GLASS_TINT_MAX,
  GLASS_TINT_MIN,
  GLASS_TINT_STOPS,
  THEME_KEY,
  tintCss,
  toneLabel,
} from "@/lib/glassAppearance";

function isDarkTheme() {
  return document.documentElement.dataset.theme === "dark";
}

function applyTint(value: number) {
  const root = document.documentElement;
  const dark = isDarkTheme();
  root.style.setProperty("--lq-tint", tintCss(dark ? GLASS_TINT_STOPS.darkTint : GLASS_TINT_STOPS.lightTint, value));
  root.style.setProperty("--lq-tint-deep", tintCss(dark ? GLASS_TINT_STOPS.darkDeep : GLASS_TINT_STOPS.lightDeep, value));
}

function applySolid(value: boolean) {
  const root = document.documentElement;
  if (value) root.dataset.glassSolid = "true";
  else delete root.dataset.glassSolid;
}

export default function GlassAppearanceControl() {
  const [tint, setTint] = useState(GLASS_TINT_DEFAULT);
  const [solid, setSolid] = useState(false);
  const [lite, setLite] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [ready, setReady] = useState(false);
  const pendingTintRef = useRef<number | null>(null);
  const tintFrameRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (tintFrameRef.current !== null) window.cancelAnimationFrame(tintFrameRef.current);
    },
    [],
  );

  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setDarkMode(root.dataset.theme === "dark");
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      let storedTint = GLASS_TINT_DEFAULT;
      let storedSolid = false;
      try {
        const raw = window.localStorage.getItem(GLASS_TINT_KEY);
        if (raw !== null) storedTint = clampGlassTint(Number(raw));
        storedSolid = window.localStorage.getItem(GLASS_SOLID_KEY) === "1";
      } catch {
        // Private mode: settings still work for this session.
      }
      applyTint(storedTint);
      applySolid(storedSolid);
      setTint(storedTint);
      setSolid(storedSolid);
      setLite(document.documentElement.dataset.glassLite === "true");
      setDarkMode(isDarkTheme());
      setReady(true);
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  function handleThemeChange(next: boolean) {
    const theme = next ? "dark" : "light";
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.style.colorScheme = theme;
    try {
      window.localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore storage failure; the theme still applies to this visit.
    }
    setDarkMode(next);
    applyTint(pendingTintRef.current ?? tint);
  }

  function handleTintChange(next: number) {
    const value = clampGlassTint(Number(next));
    // Coalesce state + root token updates to one per frame so scrubbing stays fluid.
    pendingTintRef.current = value;
    if (tintFrameRef.current === null) {
      tintFrameRef.current = window.requestAnimationFrame(() => {
        tintFrameRef.current = null;
        const pending = pendingTintRef.current;
        if (pending === null) return;
        setTint(pending);
        applyTint(pending);
      });
    }
  }

  function handleTintCommit(next: number) {
    const value = clampGlassTint(Number(next));
    try {
      window.localStorage.setItem(GLASS_TINT_KEY, String(value));
    } catch {
      // Ignore storage failure.
    }
  }

  function commitTint() {
    handleTintCommit(pendingTintRef.current ?? tint);
  }

  function handleSolidChange(next: boolean) {
    setSolid(next);
    applySolid(next);
    try {
      window.localStorage.setItem(GLASS_SOLID_KEY, next ? "1" : "0");
    } catch {
      // Ignore storage failure.
    }
  }

  function handleLiteChange(next: boolean) {
    try {
      window.localStorage.setItem(GLASS_LITE_KEY, next ? "1" : "0");
      window.localStorage.removeItem(GLASS_LITE_AUTO_KEY);
      // Solid surfaces implies Lite mode; turning Lite off must clear it too.
      if (!next) window.localStorage.setItem(GLASS_SOLID_KEY, "0");
    } catch {
      // Ignore storage failure; the current session keeps its mode.
    }
    window.location.reload();
  }

  const clarityAvailable = !lite && !solid;
  const clarityNote =
    lite && solid
      ? "Glass clarity is available when Lite mode and Solid surfaces are off."
      : lite
        ? "Glass clarity is available when Lite mode is off."
        : "Glass clarity is available when Solid surfaces is off.";

  return (
    <div
      aria-busy={!ready}
      className={`glass-appearance-control mt-5 space-y-5 ${ready ? "" : "invisible"}`}
    >
      {clarityAvailable ? (
        <div
          className="mt-3"
          onPointerUpCapture={commitTint}
          onKeyUpCapture={commitTint}
          onBlurCapture={commitTint}
        >
          <RangeSlider
            label="Glass clarity"
            showValue={false}
            value={tint}
            onChange={handleTintChange}
            min={GLASS_TINT_MIN}
            max={GLASS_TINT_MAX}
            step={1}
            color="#008765"
          />
          <p className="mt-2 text-sm leading-relaxed text-muted dark:text-muted-dark">
            <span className="font-medium text-[var(--lq-text)]">{toneLabel(tint)}.</span> Slide toward
            Clear to see more of the backdrop, or Tinted for stronger contrast.
          </p>
        </div>
      ) : (
        <p className="mt-3 text-sm leading-relaxed text-muted dark:text-muted-dark">{clarityNote}</p>
      )}
      <div className="border-t border-deep-teal/10 pt-4 dark:border-white/10">
        <Switch
          label="Dark mode"
          description="Switch between light and dark appearance."
          checked={darkMode}
          onChange={handleThemeChange}
          color="#008765"
        />
      </div>
      <div className="border-t border-deep-teal/10 pt-4 dark:border-white/10">
        <Switch
          label="Solid surfaces"
          description="Turn off transparency, blur and refraction for maximum contrast. Also turns on Lite mode."
          checked={solid}
          onChange={handleSolidChange}
          color="#008765"
        />
      </div>
      <div className="border-t border-deep-teal/10 pt-4 dark:border-white/10">
        <Switch
          label="Lite mode"
          description="Uses lightweight CSS surfaces and transitions on slower phones for smoother scrolling. Turns off Solid surfaces. Reloads the page."
          checked={lite}
          onChange={handleLiteChange}
          color="#008765"
        />
      </div>
    </div>
  );
}
