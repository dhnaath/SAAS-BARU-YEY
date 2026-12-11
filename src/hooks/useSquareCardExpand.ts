import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type React from "react";

/**
 * Manages exact 1:1 square module card dimensions (height === width)
 * and floating full-view overlay toggle state.
 */
export function useSquareCardExpand(deps: readonly unknown[] = []) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [squareSize, setSquareSize] = useState<number | null>(null);
  const [isOverflowing, setIsOverflowing] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  const measure = useCallback(() => {
    const cardEl = cardRef.current;
    if (cardEl) {
      const rectWidth = cardEl.getBoundingClientRect().width;
      const layoutWidth = cardEl.offsetWidth;
      const rawWidth = rectWidth > 0 ? rectWidth : layoutWidth;
      const width = Math.round(rawWidth * 100) / 100;
      if (width > 0) {
        setSquareSize((prev) => (prev === width ? prev : width));
      }
    }

    const contentEl = contentRef.current;
    if (contentEl) {
      const overflowing = contentEl.scrollHeight > contentEl.clientHeight + 2;
      setIsOverflowing((prev) => (prev === overflowing ? prev : overflowing));
    }
  }, []);

  useLayoutEffect(() => {
    measure();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [measure, ...deps]);

  useEffect(() => {
    measure();
    const rafId =
      typeof requestAnimationFrame !== "undefined"
        ? requestAnimationFrame(measure)
        : null;
    const timeoutId =
      typeof window !== "undefined" ? window.setTimeout(measure, 150) : null;

    if (typeof window !== "undefined") {
      window.addEventListener("resize", measure);
    }

    if (typeof ResizeObserver === "undefined") {
      return () => {
        if (rafId !== null) cancelAnimationFrame(rafId);
        if (timeoutId !== null) window.clearTimeout(timeoutId);
        if (typeof window !== "undefined") {
          window.removeEventListener("resize", measure);
        }
      };
    }

    const observer = new ResizeObserver(() => {
      measure();
    });

    const cardEl = cardRef.current;
    const contentEl = contentRef.current;
    if (cardEl) observer.observe(cardEl);
    if (contentEl) {
      observer.observe(contentEl);
      if (contentEl.firstElementChild) {
        observer.observe(contentEl.firstElementChild);
      }
    }

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (timeoutId !== null) window.clearTimeout(timeoutId);
      if (typeof window !== "undefined") {
        window.removeEventListener("resize", measure);
      }
      observer.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [measure, ...deps]);

  const toggleExpand = useCallback(() => {
    setIsExpanded((prev) => !prev);
  }, []);

  const closeExpand = useCallback(() => {
    setIsExpanded(false);
  }, []);

  // Lock height === width explicitly in pixels (with pure-CSS paddingTop: 100%
  // fallback before first measurement) so every grid card stays strictly 1:1 square.
  const outerCardStyle: React.CSSProperties = squareSize
    ? {
        height: `${squareSize}px`,
        minHeight: `${squareSize}px`,
        maxHeight: `${squareSize}px`,
        aspectRatio: "1 / 1",
      }
    : {
        height: 0,
        paddingTop: "100%",
      };

  const innerCardStyle: React.CSSProperties | undefined = squareSize
    ? { height: `${squareSize}px` }
    : undefined;

  return {
    isExpanded,
    setIsExpanded,
    toggleExpand,
    closeExpand,
    squareSize,
    isOverflowing,
    cardRef,
    contentRef,
    outerCardStyle,
    innerCardStyle,
  };
}
