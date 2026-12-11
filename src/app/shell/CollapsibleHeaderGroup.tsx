import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

interface CollapsibleHeaderPillProps {
  variant: "dot" | "bar";
  side: "left" | "right";
  edge: "outer" | "inner";
  forceExpanded?: boolean;
  ariaLabel: string;
  title: string;
  children: React.ReactNode;
}

const LEAVE_IDLE_MS = 1800;
const CLICK_IDLE_MS = 4500;

// Exact same spring physics as the bottom dock (app-dock.tsx) for unified tactile feel
const pillSpring = {
  type: "spring" as const,
  stiffness: 350,
  damping: 26,
  mass: 0.8,
};

const barSpring = {
  type: "spring" as const,
  stiffness: 380,
  damping: 28,
  mass: 0.7,
};

function CollapsibleHeaderPill({
  variant,
  side,
  edge,
  forceExpanded = false,
  ariaLabel,
  title,
  children,
}: CollapsibleHeaderPillProps) {
  const [isExpanded, setIsExpanded] = useState<boolean>(forceExpanded);
  const minimizedWidth = variant === "dot" ? 16 : 38;
  const [expandedWidth, setExpandedWidth] = useState<number>(
    variant === "dot" ? 88 : 132
  );

  const containerRef = useRef<HTMLDivElement | null>(null);
  const pillContentRef = useRef<HTMLDivElement | null>(null);
  const isHoveringRef = useRef(false);
  const forceExpandedRef = useRef(forceExpanded);
  forceExpandedRef.current = forceExpanded;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const scheduleCollapse = useCallback(
    (delayMs: number) => {
      clearTimer();
      if (isHoveringRef.current || forceExpandedRef.current) return;
      timerRef.current = setTimeout(() => {
        if (!isHoveringRef.current && !forceExpandedRef.current) {
          setIsExpanded(false);
        }
      }, delayMs);
    },
    [clearTimer]
  );

  // Continuously measure natural width of the expanded pill so sibling glides smoothly
  useLayoutEffect(() => {
    const el = pillContentRef.current;
    if (!el) return;

    const measure = () => {
      const nextWidth = Math.ceil(el.offsetWidth);
      if (nextWidth > 0) {
        setExpandedWidth(nextWidth);
      }
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [children]);

  useEffect(() => {
    if (forceExpanded) {
      clearTimer();
      setIsExpanded(true);
    } else if (!isHoveringRef.current) {
      scheduleCollapse(LEAVE_IDLE_MS);
    }
  }, [forceExpanded, clearTimer, scheduleCollapse]);

  useEffect(() => {
    return () => clearTimer();
  }, [clearTimer]);

  // Collapse on outside pointer interaction when opened via click/touch
  useEffect(() => {
    if (!isExpanded || forceExpanded) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        isHoveringRef.current = false;
        clearTimer();
        setIsExpanded(false);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [isExpanded, forceExpanded, clearTimer]);

  const handleMouseEnter = () => {
    isHoveringRef.current = true;
    clearTimer();
    setIsExpanded(true);
  };

  const handleMouseLeave = () => {
    isHoveringRef.current = false;
    if (forceExpandedRef.current) return;
    scheduleCollapse(LEAVE_IDLE_MS);
  };

  const handleExpandClick = () => {
    clearTimer();
    setIsExpanded(true);
    if (!isHoveringRef.current && !forceExpandedRef.current) {
      scheduleCollapse(CLICK_IDLE_MS);
    }
  };

  // Anchor alignment so inner gap between dot & bar stays crisp (~8px) while hit target is generous
  const isLeftAnchored = side === "left";
  const indicatorJustify =
    (side === "left" && edge === "outer") || (side === "right" && edge === "inner")
      ? "justify-end"
      : "justify-start";

  return (
    <motion.div
      ref={containerRef}
      initial={false}
      animate={{ width: isExpanded ? expandedWidth : minimizedWidth }}
      transition={pillSpring}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="relative pointer-events-auto flex items-center h-[46px] shrink-0 overflow-visible"
    >
      {/* Expanded Pill Layer — stays mounted and glides smoothly in/out simultaneously like the bottom dock */}
      <motion.div
        ref={pillContentRef}
        initial={false}
        animate={
          isExpanded
            ? {
                y: 0,
                opacity: 1,
                scale: 1,
                pointerEvents: "auto" as const,
              }
            : {
                y: -22,
                opacity: 0,
                scale: 0.88,
                pointerEvents: "none" as const,
              }
        }
        transition={pillSpring}
        aria-hidden={!isExpanded}
        style={{
          transformOrigin: isLeftAnchored ? "left center" : "right center",
        }}
        className={`absolute top-0 bottom-0 ${isLeftAnchored ? "left-0" : "right-0"} w-max flex items-center shrink-0`}
      >
        {children}
      </motion.div>

      {/* Minimized Indicator Layer — exact same color, 4px thickness, and barSpring choreography as app-dock */}
      <motion.button
        type="button"
        initial={false}
        animate={
          isExpanded
            ? {
                y: -16,
                opacity: 0,
                scaleX: 0.5,
                scaleY: 0.5,
                pointerEvents: "none" as const,
              }
            : {
                y: 0,
                opacity: 1,
                scaleX: 1,
                scaleY: 1,
                pointerEvents: "auto" as const,
              }
        }
        transition={barSpring}
        onClick={handleExpandClick}
        onTouchStart={handleExpandClick}
        tabIndex={isExpanded ? -1 : 0}
        title={title}
        aria-label={ariaLabel}
        aria-expanded={isExpanded}
        style={{
          width: minimizedWidth,
          transformOrigin: isLeftAnchored ? "left center" : "right center",
        }}
        className={`group absolute top-0 bottom-0 ${isLeftAnchored ? "left-0" : "right-0"} inline-flex items-center ${indicatorJustify} h-[46px] rounded-full cursor-pointer shrink-0`}
      >
        {variant === "dot" ? (
          <span
            className="block w-[4px] h-[4px] rounded-full bg-muted-foreground backdrop-blur-md shadow-xs ring-1 ring-black/5 dark:ring-white/10 transition-all duration-300 ease-out group-hover:w-[5px] group-hover:h-[5px] group-hover:bg-foreground group-hover:shadow-[0_0_14px_rgba(0,0,0,0.22)] dark:group-hover:shadow-[0_0_14px_rgba(255,255,255,0.45)] shrink-0"
            aria-hidden="true"
          />
        ) : (
          <span
            className="block w-7 h-[4px] rounded-full bg-muted-foreground backdrop-blur-md shadow-xs ring-1 ring-black/5 dark:ring-white/10 transition-all duration-300 ease-out group-hover:w-8 group-hover:h-[5px] group-hover:bg-foreground group-hover:shadow-[0_0_14px_rgba(0,0,0,0.22)] dark:group-hover:shadow-[0_0_14px_rgba(255,255,255,0.45)] shrink-0"
            aria-hidden="true"
          />
        )}
      </motion.button>
    </motion.div>
  );
}

interface CollapsibleHeaderGroupProps {
  side: "left" | "right";
  /** Keep the 2-icon dot pill expanded (e.g., while its sidebar is open) */
  forceShortExpanded?: boolean;
  /** Keep the 3-icon bar pill expanded (e.g., while info/settings panel is open) */
  forceLongExpanded?: boolean;
  /** Optional data-* attribute forwarded to the outer container */
  dataAttr?: Record<string, string>;
  /** 2-icon pill (Sidebar Kiri + Home / Bintang + Sidebar Kanan) — morphs 1:1 from the dot */
  shortPill: React.ReactNode;
  /** 3-icon pill (Undo/Refresh/Redo / Info/Sortir/Setting) — morphs 1:1 from the long bar */
  longPill: React.ReactNode;
}

/**
 * CollapsibleHeaderGroup
 *
 * Each floating header pill morphs independently 1:1 in place with the exact same
 * simultaneous spring physics as the bottom dock:
 * - Dot (`•`) <-> 2-icon pill (`[Sidebar Kiri, Home]` on left, `[Bintang, Sidebar Kanan]` on right)
 * - Long bar (`━━━`) <-> 3-icon pill (`[←, ↻, →]` on left, `[i, ⇅, ⚙]` on right)
 */
export function CollapsibleHeaderGroup({
  side,
  forceShortExpanded = false,
  forceLongExpanded = false,
  dataAttr,
  shortPill,
  longPill,
}: CollapsibleHeaderGroupProps) {
  const shortNode = (
    <CollapsibleHeaderPill
      variant="dot"
      side={side}
      edge="outer"
      forceExpanded={forceShortExpanded}
      ariaLabel={
        side === "left"
          ? "Buka navigasi sidebar kiri dan beranda"
          : "Buka bintang dan sidebar kanan"
      }
      title={
        side === "left"
          ? "Sidebar Kiri & Home"
          : "Bintang & Sidebar Kanan"
      }
    >
      {shortPill}
    </CollapsibleHeaderPill>
  );

  const longNode = (
    <CollapsibleHeaderPill
      variant="bar"
      side={side}
      edge="inner"
      forceExpanded={forceLongExpanded}
      ariaLabel={
        side === "left"
          ? "Buka kontrol mundur, muat ulang, dan maju"
          : "Buka kontrol info, sortir, dan pengaturan"
      }
      title={
        side === "left"
          ? "Undo, Refresh & Redo"
          : "Info, Sortir & Pengaturan"
      }
    >
      {longPill}
    </CollapsibleHeaderPill>
  );

  return (
    <div
      {...dataAttr}
      className="pointer-events-auto flex items-center gap-2 h-[46px] shrink-0"
    >
      {side === "left" ? (
        <>
          {shortNode}
          {longNode}
        </>
      ) : (
        <>
          {longNode}
          {shortNode}
        </>
      )}
    </div>
  );
}
