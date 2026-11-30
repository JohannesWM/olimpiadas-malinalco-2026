"use client";

import React from "react";

interface MalinalcoEmblemProps {
  className?: string;
  variant?: "default" | "light";
}

/**
 * Custom Mexico '68-inspired geometric op-art emblem for Malinalco 2026:
 * concentric parallel athletic track arcs forming a Mexican sun & crest.
 */
export function MalinalcoEmblem({
  className = "h-10 w-10",
  variant = "default",
}: MalinalcoEmblemProps) {
  const outerStroke = variant === "light" ? "#F7F4EC" : "#006847";
  const accentStroke = "#CE1126";
  const bgFill = variant === "light" ? "#005238" : "#F7F4EC";
  const borderColor = variant === "light" ? "rgba(247,244,236,0.28)" : "#DED6C5";

  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <rect
        x="1"
        y="1"
        width="46"
        height="46"
        rx="11"
        fill={bgFill}
        stroke={borderColor}
        strokeWidth="1.5"
      />
      {/* Concentric Mexico '68 track arcs */}
      <path
        d="M9 32 A15 15 0 0 1 39 32"
        stroke={outerStroke}
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M12.5 32 A11.5 11.5 0 0 1 35.5 32"
        stroke={outerStroke}
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M16 32 A8 8 0 0 1 32 32"
        stroke={accentStroke}
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M19.5 32 A4.5 4.5 0 0 1 28.5 32"
        stroke={outerStroke}
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      {/* 5-line base horizon track */}
      <line x1="7" y1="35.5" x2="41" y2="35.5" stroke={accentStroke} strokeWidth="1.6" />
      <line x1="7" y1="38.5" x2="41" y2="38.5" stroke={outerStroke} strokeWidth="1.6" />
      <circle cx="24" cy="11.5" r="2.2" fill={accentStroke} />
    </svg>
  );
}

interface Mexico68TrackRuleProps {
  color?: "crimson" | "green" | "bone";
  className?: string;
}

/**
 * Authentic 5-parallel-line horizontal track stripe from the Malinalco 2026 PDF.
 */
export function Mexico68TrackRule({
  color = "crimson",
  className = "",
}: Mexico68TrackRuleProps) {
  const stroke =
    color === "green"
      ? "#006847"
      : color === "bone"
      ? "#F7F4EC"
      : "#CE1126";

  return (
    <div
      className={`w-full overflow-hidden ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 1200 18"
        preserveAspectRatio="none"
        className="block h-[14px] w-full"
      >
        <line x1="0" y1="2" x2="1200" y2="2" stroke={stroke} strokeWidth="1.7" />
        <line x1="0" y1="5.5" x2="1200" y2="5.5" stroke={stroke} strokeWidth="1.7" />
        <line x1="0" y1="9" x2="1200" y2="9" stroke={stroke} strokeWidth="1.7" />
        <line x1="0" y1="12.5" x2="1200" y2="12.5" stroke={stroke} strokeWidth="1.7" />
        <line x1="0" y1="16" x2="1200" y2="16" stroke={stroke} strokeWidth="1.7" />
      </svg>
    </div>
  );
}

interface MedalDotProps {
  type: "gold" | "silver" | "bronze";
  size?: "sm" | "md";
}

/**
 * Geometric Olympic medal circle with crisp inner ring detail.
 */
export function MedalDot({ type, size = "sm" }: MedalDotProps) {
  const fill =
    type === "gold"
      ? "#D49B1A"
      : type === "silver"
      ? "#8B9794"
      : "#B86238";
  const ring =
    type === "gold"
      ? "#8E6307"
      : type === "silver"
      ? "#4E5956"
      : "#7D3919";
  const dims = size === "md" ? "h-4 w-4" : "h-3 w-3";

  return (
    <span
      className={`inline-block shrink-0 rounded-full border ${dims}`}
      style={{ backgroundColor: fill, borderColor: ring }}
      aria-hidden="true"
    />
  );
}
