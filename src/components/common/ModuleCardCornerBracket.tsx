import React from "react";

/**
 * Clean straight diagonal scissor-cut triangle ("potongan lurus siku") at the top-right corner
 * in a 100x100 viewBox. Outer corner is cleanly clipped by the card's rounded-tr-[11px] overflow-hidden.
 */
export const CORNER_BRACKET_PATH = "M 0,0 L 100,0 L 100,100 Z";

/**
 * Crisp 45-degree straight diagonal cut line running from top edge (0,0) to right edge (100,100).
 */
export const CORNER_BRACKET_INNER_PATH = "M 0,0 L 100,100";

interface ModuleCardCornerBracketProps {
  className?: string;
}

/**
 * Ultra-minimalist straight-cut top-right corner hairline matching the thin border-border/60
 * card control buttons (used on directory cards without an interactive corner menu).
 */
export function ModuleCardCornerBracket({
  className = "w-8 h-8",
}: ModuleCardCornerBracketProps) {
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none select-none absolute top-0 right-0 z-20 block ${className}`}
    >
      <svg
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full"
      >
        <path d={CORNER_BRACKET_PATH} className="fill-transparent" />
        <path
          d={CORNER_BRACKET_INNER_PATH}
          className="stroke-border/60"
          strokeWidth="3.1"
        />
      </svg>
    </span>
  );
}
