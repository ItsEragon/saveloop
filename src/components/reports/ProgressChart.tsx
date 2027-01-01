"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { formatMoney, getCurrency } from "@/lib/savings/currency";
import { formatSavedDate } from "@/lib/savings/dates";
import { daysInclusive } from "@/lib/savings/reports";

const Y_TOP = 4;
const Y_BOTTOM = 96;
const GRID_PERCENTS = [Y_TOP, (Y_TOP + Y_BOTTOM) / 2, Y_BOTTOM];

function formatTick(date, locale, compact) {
  if (!date) return "";
  const [year, month, day] = date.split("-").map(Number);
  const dateValue = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat(
    locale,
    compact
      ? { day: "numeric", month: "short", timeZone: "UTC" }
      : { month: "short", year: "numeric", timeZone: "UTC" },
  ).format(dateValue);
}

export default function ProgressChart({ data, currency, locale }) {
  const pathname = usePathname();
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const plotRef = useRef<HTMLDivElement | null>(null);
  const pointerFrameRef = useRef<number | null>(null);
  const pendingClientXRef = useRef<number | null>(null);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setActiveIndex(null));
    return () => window.cancelAnimationFrame(frame);
  }, [pathname, data.start, data.end, data.label]);

  useEffect(
    () => () => {
      if (pointerFrameRef.current !== null) window.cancelAnimationFrame(pointerFrameRef.current);
    },
    [],
  );
  const points = data.points;
  const count = points.length;
  const lastIndex = count - 1;
  const hasScale = data.maxValueMinor > 0;
  const yMax = hasScale ? data.maxValueMinor : 1;

  const geometry = useMemo(() => {
    const coordinates = points.map((point, index) => ({
      x: count === 1 ? 500 : (index / (count - 1)) * 1000,
      y: Y_BOTTOM - Math.max(0, Math.min(1, point.cumulativeMinor / yMax)) * (Y_BOTTOM - Y_TOP),
    }));
    const paceCoordinates = data.isAll
      ? points.map((point, index) => ({
          x: count === 1 ? 500 : (index / (count - 1)) * 1000,
          y: Y_BOTTOM - Math.max(0, Math.min(1, (point.paceMinor ?? 0) / yMax)) * (Y_BOTTOM - Y_TOP),
        }))
      : [];
    const join = (items) => items.map((p, index) => `${index === 0 ? "M" : "L"} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(" ");
    const linePath = count > 1 ? join(coordinates) : null;
    const areaPath = count > 1
      ? `${linePath} L ${coordinates[lastIndex].x.toFixed(2)} ${Y_BOTTOM} L ${coordinates[0].x.toFixed(2)} ${Y_BOTTOM} Z`
      : null;
    const pacePath = data.isAll && count > 1 ? join(paceCoordinates) : null;
    return { coordinates, linePath, areaPath, pacePath };
  }, [points, count, lastIndex, yMax, data.isAll]);

  const activePoint = activeIndex !== null ? points[activeIndex] : null;
  const markerIndex = activeIndex ?? lastIndex;
  const markerPoint = markerIndex >= 0 ? points[markerIndex] : null;
  const markerXPct = count <= 1 ? 50 : (markerIndex / (count - 1)) * 100;
  const markerYPct = markerPoint
    ? Y_BOTTOM - Math.max(0, Math.min(1, markerPoint.cumulativeMinor / yMax)) * (Y_BOTTOM - Y_TOP)
    : Y_BOTTOM;
  const activeXPct = activeIndex !== null && count > 1 ? (activeIndex / (count - 1)) * 100 : 50;

  const majorFactor = 10 ** (getCurrency(currency)?.exponent ?? 2);
  const middleTickMinor = Math.round(yMax / 2 / majorFactor) * majorFactor;
  const yLabels = hasScale
    ? [formatMoney(yMax, currency), formatMoney(middleTickMinor, currency), formatMoney(0, currency)]
    : ["", "", formatMoney(0, currency)];
  const spanDays = daysInclusive(data.start, data.end);
  const compactTicks = spanDays <= 60;
  const tickIndices = count <= 1
    ? [0]
    : [...new Set([0, Math.round(lastIndex / 2), lastIndex])];
  const tickLabels = tickIndices.map((index) => formatTick(points[index]?.date, locale, compactTicks));

  function applyPointer(clientX) {
    const rect = plotRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || count === 0) return;
    const fraction = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    setActiveIndex(count === 1 ? 0 : Math.round(fraction * lastIndex));
  }

  // Coalesce pointer moves to one state update per animation frame.
  function handlePointer(event) {
    pendingClientXRef.current = event.clientX;
    if (pointerFrameRef.current !== null) return;
    pointerFrameRef.current = window.requestAnimationFrame(() => {
      pointerFrameRef.current = null;
      const clientX = pendingClientXRef.current;
      if (clientX !== null) applyPointer(clientX);
    });
  }

  function clearPointer() {
    pendingClientXRef.current = null;
    if (pointerFrameRef.current !== null) {
      window.cancelAnimationFrame(pointerFrameRef.current);
      pointerFrameRef.current = null;
    }
    setActiveIndex(null);
  }

  function handleKeyDown(event) {
    if (!count) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      const current = activeIndex ?? lastIndex;
      const delta = event.key === "ArrowRight" ? 1 : -1;
      setActiveIndex(Math.min(lastIndex, Math.max(0, current + delta)));
    } else if (event.key === "Home") {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setActiveIndex(lastIndex);
    } else if (event.key === "Escape") {
      setActiveIndex(null);
    }
  }

  const summary = count > 0
    ? `${data.label}, ${formatSavedDate(data.start, locale)} to ${formatSavedDate(data.end, locale)}. `
      + `${data.isAll ? "Saved so far" : "Saved in this window"} ${formatMoney(data.totalMinor, currency)}.`
    : `${data.label} progress chart. No dates in this window.`;

  return (
    <div className="mt-5 min-w-0 select-none">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium opacity-70">
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="size-1.5 rounded-pill bg-jade dark:bg-mint" />
          {data.isAll ? "Saved" : "Cumulative saved"}
        </span>
        {data.isAll ? (
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="h-px w-4 border-t border-dashed border-current opacity-60" />
            Pace target
          </span>
        ) : null}
      </div>

      <div className="mt-3 flex h-[220px] sm:h-[260px]">
        <div aria-hidden="true" className="relative w-14 shrink-0 sm:w-16">
          {GRID_PERCENTS.map((top, index) => (
            <span
              key={top}
              className="absolute right-2 -translate-y-1/2 text-xs tabular-nums whitespace-nowrap opacity-60"
              style={{ top: `${top}%` }}
            >
              {yLabels[index]}
            </span>
          ))}
        </div>

        <div
          ref={plotRef}
          role="group"
          tabIndex={0}
          aria-label={`${summary} Use left and right arrow keys to inspect dates.`}
          onPointerDown={handlePointer}
          onPointerMove={(event) => {
            if (event.pointerType === "mouse" || event.buttons > 0) handlePointer(event);
          }}
          onPointerLeave={(event) => {
            if (event.pointerType === "mouse") clearPointer();
          }}
          onBlur={clearPointer}
          onKeyDown={handleKeyDown}
          className="relative min-w-0 flex-1 cursor-crosshair touch-pan-y rounded-compact outline-none focus-visible:ring-2 focus-visible:ring-jade/60 dark:focus-visible:ring-mint/60"
        >
          {GRID_PERCENTS.map((top) => (
            <div
              key={top}
              aria-hidden="true"
              className="pointer-events-none absolute right-0 left-0 border-t border-deep-teal/10 dark:border-white/10"
              style={{ top: `${top}%` }}
            />
          ))}

          <svg
            aria-hidden="true"
            viewBox="0 0 1000 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
          >
            {geometry.pacePath ? (
              <path
                d={geometry.pacePath}
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.38"
                strokeWidth="1.25"
                strokeDasharray="4 5"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            ) : null}
            {geometry.areaPath ? (
              <path
                d={geometry.areaPath}
                fill="var(--lq-accent)"
                fillOpacity="0.1"
                className="chart-area-in"
              />
            ) : null}
            {geometry.linePath ? (
              <path
                d={geometry.linePath}
                fill="none"
                stroke="var(--lq-accent)"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
                pathLength="1"
                className="chart-line-in"
              />
            ) : null}
          </svg>

          {data.totalMinor === 0 ? (
            <p className="pointer-events-none absolute inset-x-0 bottom-8 text-center text-xs font-medium opacity-55">
              No savings in this window yet
            </p>
          ) : null}

          {activePoint ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 bottom-0 w-px bg-deep-teal/20 dark:bg-white/20"
              style={{ left: `${activeXPct}%` }}
            />
          ) : null}

          {markerPoint ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-pill border-2 border-white bg-jade shadow-sm dark:border-deep-teal dark:bg-mint"
              style={{ left: `${markerXPct}%`, top: `${markerYPct}%` }}
            />
          ) : null}

          {activePoint ? (
            <div
              className="pointer-events-none absolute top-2 z-10 min-w-[9.5rem] rounded-inset border border-deep-teal/10 bg-white/95 px-3 py-2.5 text-xs shadow-[var(--lq-shadow)] dark:border-white/15 dark:bg-deep-teal/95"
              style={{
                left: `${activeXPct}%`,
                transform: `translateX(-${activeXPct}%)`,
              }}
            >
              <p className="font-medium">{formatSavedDate(activePoint.date, locale)}</p>
              <dl className="mt-1.5 space-y-1 tabular-nums">
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="opacity-65">{data.isAll ? "Saved" : "In window"}</dt>
                  <dd className="font-medium">{formatMoney(activePoint.cumulativeMinor, currency)}</dd>
                </div>
                {data.isAll ? (
                  <div className="flex items-baseline justify-between gap-4">
                    <dt className="opacity-65">Pace target</dt>
                    <dd>{formatMoney(activePoint.paceMinor ?? 0, currency)}</dd>
                  </div>
                ) : null}
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="opacity-65">That day</dt>
                  <dd>{formatMoney(activePoint.dailyMinor, currency)}</dd>
                </div>
              </dl>
            </div>
          ) : null}
        </div>
      </div>

      <div className="relative mt-2 ml-14 h-4 text-xs tabular-nums opacity-60 sm:ml-16">
        {tickLabels.length === 1 ? (
          <span className="absolute left-1/2 -translate-x-1/2">{tickLabels[0]}</span>
        ) : tickLabels.length === 2 ? (
          <>
            <span className="absolute left-0">{tickLabels[0]}</span>
            <span className="absolute right-0">{tickLabels[1]}</span>
          </>
        ) : (
          <>
            <span className="absolute left-0">{tickLabels[0]}</span>
            <span className="absolute left-1/2 -translate-x-1/2">{tickLabels[1]}</span>
            <span className="absolute right-0">{tickLabels[tickLabels.length - 1]}</span>
          </>
        )}
      </div>

      <p className="sr-only" aria-live="polite">
        {activePoint
          ? `${formatSavedDate(activePoint.date, locale)}: ${data.isAll ? "saved" : "saved in window"} ${formatMoney(activePoint.cumulativeMinor, currency)}, that day ${formatMoney(activePoint.dailyMinor, currency)}.`
          : ""}
      </p>
    </div>
  );
}
