import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { useDockStore } from "@/hooks/useDockState";
import { ModuleCardCornerBracket } from "./ModuleCardCornerBracket";

interface ExpandedCardFloatingModalProps {
  isOpen: boolean;
  onClose: () => void;
  anchorRef: React.RefObject<HTMLElement | null>;
  header: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  topRightAction?: React.ReactNode;
  cardClassName?: string;
}

interface FloatingRect {
  left: number;
  top: number;
  width: number;
  minHeight: number;
  maxHeight: number;
  overlapsDock: boolean;
}

/**
 * In-place elevated floating card overlay:
 * stays anchored at the exact position & width of its grid card,
 * stepping forward above surrounding cards without shifting the grid layout.
 * Portals inside #mainContent at z-[18]/z-[19] so the Header (z-20),
 * maximized AppDock (z-50), and Dock modals (z-40/z-50) always remain in front.
 */
export function ExpandedCardFloatingModal({
  isOpen,
  onClose,
  anchorRef,
  header,
  children,
  footer,
  topRightAction,
  cardClassName = "p-5 gap-4",
}: ExpandedCardFloatingModalProps) {
  const floatingRef = useRef<HTMLDivElement>(null);
  const [rect, setRect] = useState<FloatingRect | null>(null);
  const isDockMinimized = useDockStore((s) => s.isMinimized);

  const updatePosition = useCallback(() => {
    const anchor = anchorRef.current;
    if (!anchor || typeof window === "undefined") return;

    const r = anchor.getBoundingClientRect();
    const margin = 12;
    const topSafeMargin = 72;
    const dockClearance = 96;
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;

    // Target width = equivalent to a 3.5-column grid card (between 3-col and 4-col)
    let targetWidth = r.width * (4 / 3.5);
    let minLeftBound = margin;
    let maxRightBound = viewportW - margin;

    const gridEl = anchor.parentElement;
    if (gridEl) {
      const gridRect = gridEl.getBoundingClientRect();
      const computed = window.getComputedStyle(gridEl);
      const colGap = parseFloat(computed.columnGap) || 20;
      if (gridRect.width > r.width * 2.5) {
        targetWidth = (gridRect.width - 2.5 * colGap) / 3.5;
        minLeftBound = Math.max(margin, gridRect.left);
        maxRightBound = Math.min(viewportW - margin, gridRect.right);
      }
    }

    const width = Math.min(
      Math.max(r.width, targetWidth),
      viewportW - margin * 2
    );

    // Stay centered right over the anchor card, flush with grid edges on col 1 & col 4
    const anchorCenterX = r.left + r.width / 2;
    const idealLeft = anchorCenterX - width / 2;
    const clampedMaxLeft = Math.max(minLeftBound, maxRightBound - width);
    const left = Math.max(minLeftBound, Math.min(idealLeft, clampedMaxLeft));

    const minHeight = Math.min(r.height, viewportH - margin * 2);
    const maxHeight = Math.max(minHeight, viewportH - topSafeMargin - margin);

    // Stay directly in place at the card's exact top; only nudge upward
    // if the expanded content would overflow past the bottom of the viewport.
    let top = r.top;
    let renderedHeight = minHeight;
    const floatingEl = floatingRef.current;
    if (floatingEl) {
      renderedHeight = Math.min(
        Math.max(floatingEl.scrollHeight, minHeight),
        maxHeight
      );
      if (top + renderedHeight > viewportH - margin) {
        top = Math.max(topSafeMargin, viewportH - renderedHeight - margin);
      }
    }
    if (top < topSafeMargin) {
      top = Math.min(r.top, topSafeMargin);
      if (top < margin) top = margin;
    }

    const overlapsDock =
      !isDockMinimized && top + renderedHeight > viewportH - dockClearance;

    setRect((prev) => {
      if (
        prev &&
        Math.abs(prev.left - left) < 0.5 &&
        Math.abs(prev.top - top) < 0.5 &&
        Math.abs(prev.width - width) < 0.5 &&
        Math.abs(prev.minHeight - minHeight) < 0.5 &&
        Math.abs(prev.maxHeight - maxHeight) < 0.5 &&
        prev.overlapsDock === overlapsDock
      ) {
        return prev;
      }
      return { left, top, width, minHeight, maxHeight, overlapsDock };
    });
  }, [anchorRef, isDockMinimized]);

  useLayoutEffect(() => {
    if (!isOpen) return;
    updatePosition();
    const rafId =
      typeof requestAnimationFrame !== "undefined"
        ? requestAnimationFrame(updatePosition)
        : null;
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [isOpen, updatePosition]);

  useEffect(() => {
    if (!isOpen || typeof window === "undefined") return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };

    const handleScroll = (e: Event) => {
      if (floatingRef.current && e.target instanceof Node && floatingRef.current.contains(e.target)) {
        return;
      }
      updatePosition();
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", handleScroll, true);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(() => updatePosition());
      if (anchorRef.current) observer.observe(anchorRef.current);
      if (floatingRef.current) observer.observe(floatingRef.current);
    }

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", handleScroll, true);
      observer?.disconnect();
    };
  }, [isOpen, Boolean(rect), onClose, updatePosition, anchorRef]);

  if (typeof document === "undefined") {
    return null;
  }

  const portalTarget = document.getElementById("mainContent") ?? document.body;

  return createPortal(
    <AnimatePresence>
      {isOpen && rect && (
        <>
          {/* Click outside overlay to dismiss - below Header (z-20) & Dock (z-50), no blur or black backdrop */}
          <div
            className="fixed inset-0 z-[18]"
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            onPointerDown={(e) => e.stopPropagation()}
          />

          {/* Floating card standing directly in place above surrounding cards, behind Dock (z-50) & Header (z-20) */}
          <motion.div
            ref={floatingRef}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            style={{
              position: "fixed",
              left: `${rect.left}px`,
              top: `${rect.top}px`,
              width: `${rect.width}px`,
              minHeight: `${rect.minHeight}px`,
              maxHeight: `${rect.maxHeight}px`,
              transformOrigin: "top center",
            }}
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="false"
            className={`z-[19] pointer-events-auto rounded-[28px] rounded-tr-[11px] bg-white dark:bg-zinc-900 border border-neutral-200 dark:border-zinc-800 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.22)] dark:shadow-[0_24px_60px_-12px_rgba(0,0,0,0.65)] ring-1 ring-black/5 dark:ring-white/10 flex flex-col overflow-hidden cursor-default text-left ${cardClassName}`}
          >
            {topRightAction ?? <ModuleCardCornerBracket />}
            <div className="shrink-0">{header}</div>

            <div
              className={`flex-1 min-h-0 overflow-y-auto no-scrollbar ${
                rect.overlapsDock ? "pb-16" : ""
              }`}
            >
              {children}
            </div>

            {footer && <div className="shrink-0">{footer}</div>}
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    portalTarget
  );
}
