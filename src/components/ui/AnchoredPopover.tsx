"use client";

import { useLayoutEffect, useRef } from "react";
import type { ReactNode, RefObject } from "react";
import { createPortal } from "react-dom";

const VIEWPORT_MARGIN = 8;

export default function AnchoredPopover({
  anchorRef,
  matchWidth = true,
  align = "start",
  width = 304,
  offset = 8,
  children,
}: {
  anchorRef: RefObject<HTMLElement | null>;
  matchWidth?: boolean;
  align?: "start" | "center";
  width?: number;
  offset?: number;
  children: ReactNode;
}) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    const anchor = anchorRef.current;
    const panel = wrapperRef.current;
    if (!anchor || !panel) return undefined;
    const anchorElement = anchor;
    const panelElement = panel;

    function position() {
      const a = anchorElement.getBoundingClientRect();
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
      const panelHeight = panelElement.offsetHeight;
      let top = a.bottom + offset;
      const maxTop = viewportHeight - VIEWPORT_MARGIN - panelHeight;
      if (top > maxTop) {
        const above = a.top - offset - panelHeight;
        top = above >= VIEWPORT_MARGIN ? above : Math.max(VIEWPORT_MARGIN, maxTop);
      }
      panelElement.style.left = `${Math.round(left)}px`;
      panelElement.style.top = `${Math.round(top)}px`;
      panelElement.style.width = `${Math.round(resolvedWidth)}px`;
    }

    position();
    const observer = new ResizeObserver(position);
    observer.observe(panelElement);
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
