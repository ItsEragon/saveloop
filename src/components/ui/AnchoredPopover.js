"use client";

import { useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";

const VIEWPORT_MARGIN = 8;

export default function AnchoredPopover({
  anchorRef,
  matchWidth = true,
  align = "start",
  width = 304,
  offset = 8,
  children,
}) {
  const wrapperRef = useRef(null);

  useLayoutEffect(() => {
    const anchor = anchorRef.current;
    const panel = wrapperRef.current;
    if (!anchor || !panel) return undefined;

    function position() {
      const a = anchor.getBoundingClientRect();
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      const targetWidth = matchWidth ? a.width : width;
      const resolvedWidth = Math.min(targetWidth, viewportWidth - VIEWPORT_MARGIN * 2);
      const preferredLeft = align === "center"
        ? a.left + a.width / 2 - resolvedWidth / 2
        : a.left;
      const left = Math.min(
        Math.max(preferredLeft, VIEWPORT_MARGIN),
        Math.max(VIEWPORT_MARGIN, viewportWidth - VIEWPORT_MARGIN - resolvedWidth),
      );
      const panelHeight = panel.offsetHeight;
      let top = a.bottom + offset;
      const maxTop = viewportHeight - VIEWPORT_MARGIN - panelHeight;
      if (top > maxTop) {
        const above = a.top - offset - panelHeight;
        top = above >= VIEWPORT_MARGIN ? above : Math.max(VIEWPORT_MARGIN, maxTop);
      }
      panel.style.left = `${Math.round(left)}px`;
      panel.style.top = `${Math.round(top)}px`;
      panel.style.width = `${Math.round(resolvedWidth)}px`;
    }

    position();
    const observer = new ResizeObserver(position);
    observer.observe(panel);
    window.addEventListener("scroll", position, true);
    window.addEventListener("resize", position);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", position, true);
      window.removeEventListener("resize", position);
    };
  }, [anchorRef, align, matchWidth, offset, width]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <div ref={wrapperRef} className="fixed z-50" style={{ left: 0, top: 0 }}>
      {children}
    </div>,
    document.body,
  );
}
