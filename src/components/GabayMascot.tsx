"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils";

export type MascotMood = "idle" | "curious" | "peek" | "celebrate" | "fly";

interface GabayMascotProps {
  mood?: MascotMood;
  size?: "sm" | "md" | "lg";
  lookX?: number;
  lookY?: number;
  interactive?: boolean;
  onInteract?: () => void;
  className?: string;
}

const SIZE_MAP = {
  sm: "w-9 h-9",
  md: "w-14 h-14",
  lg: "w-40 h-40",
};

export function GabayMascot({
  mood = "idle",
  size = "md",
  lookX = 0,
  lookY = 0,
  interactive = false,
  onInteract,
  className,
}: GabayMascotProps) {
  const [hovered, setHovered] = useState(false);
  const [flyingBurst, setFlyingBurst] = useState(false);

  const effectiveMood: MascotMood = flyingBurst ? "fly" : mood;
  const isPeek = effectiveMood === "peek";
  const isCelebrate = effectiveMood === "celebrate";
  const isCurious = effectiveMood === "curious";
  const isFly = effectiveMood === "fly";

  const pupilX = isCurious ? 2 : lookX;
  const pupilY = isCurious ? 2 : lookY;

  const handleClick = () => {
    if (!interactive) return;
    setFlyingBurst(true);
    onInteract?.();
    setTimeout(() => setFlyingBurst(false), 2400);
  };

  const bodyTiltStyle =
    size === "lg" && !isFly
      ? {
          transform: `rotate(${(lookX * 1.4).toFixed(1)}deg) translate(${(lookX * 0.8).toFixed(1)}px, ${(lookY * 0.6).toFixed(1)}px)`,
        }
      : undefined;

  const Wrapper = interactive ? "button" : "div";

  return (
    <Wrapper
      type={interactive ? "button" : undefined}
      onClick={interactive ? handleClick : undefined}
      onMouseEnter={interactive ? () => setHovered(true) : undefined}
      onMouseLeave={interactive ? () => setHovered(false) : undefined}
      aria-label={interactive ? "Kiko the Gabay owl — click to make him fly and wave" : undefined}
      aria-hidden={interactive ? undefined : true}
      className={cn(
        "relative inline-flex items-center justify-center select-none shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-full",
        SIZE_MAP[size],
        interactive && "cursor-pointer transition-transform duration-200 hover:scale-105 active:scale-95",
        isFly
          ? "z-50 animate-gabay-fly"
          : size === "lg" || size === "md"
          ? "animate-gabay-float"
          : "",
        className
      )}
    >
      <svg
        viewBox="0 0 160 160"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={bodyTiltStyle}
        className="w-full h-full drop-shadow-[0_14px_20px_rgba(15,118,110,0.28)] transition-transform duration-200 ease-out"
      >
        <defs>
          <radialGradient id="gabayBodyGrad" cx="38%" cy="30%" r="68%">
            <stop offset="0%" stopColor="#2DD4BF" />
            <stop offset="48%" stopColor="#0F766E" />
            <stop offset="100%" stopColor="#0B3B38" />
          </radialGradient>

          <radialGradient id="gabayBellyGrad" cx="45%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="70%" stopColor="#E6F7F4" />
            <stop offset="100%" stopColor="#B8E3DC" />
          </radialGradient>

          <linearGradient id="gabayAmberGrad" x1="20%" y1="10%" x2="80%" y2="90%">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="45%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>

          <linearGradient id="gabayWingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#2DD4BF" />
            <stop offset="55%" stopColor="#0F766E" />
            <stop offset="100%" stopColor="#115E59" />
          </linearGradient>

          <radialGradient id="gabayHighlight" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Ground Shadow shrinks when flying */}
        <ellipse
          cx="80"
          cy="148"
          rx={isFly ? "28" : "42"}
          ry={isFly ? "5" : "7"}
          fill="#0F766E"
          fillOpacity={isFly ? "0.1" : "0.18"}
          className="transition-all duration-300"
        />

        {/* Left Wing (resting/flapping behind body, hidden when covering eyes) */}
        <g
          className={cn(
            "origin-[36px_86px] transition-all duration-300 ease-out",
            isPeek
              ? "opacity-0 scale-90"
              : isFly || isCelebrate
              ? "animate-gabay-flap-fast-left"
              : "animate-gabay-flap-left"
          )}
          style={
            !isPeek && hovered && !isFly
              ? { transform: "rotate(26deg) translateY(-4px)" }
              : undefined
          }
        >
          <ellipse cx="26" cy="96" rx="14" ry="25" transform="rotate(14 26 96)" fill="url(#gabayWingGrad)" />
        </g>

        {/* Right Wing (resting/flapping behind body, hidden when covering eyes) */}
        <g
          className={cn(
            "origin-[124px_86px] transition-all duration-300 ease-out",
            isPeek
              ? "opacity-0 scale-90"
              : isFly || isCelebrate
              ? "animate-gabay-flap-fast-right"
              : "animate-gabay-flap-right"
          )}
          style={
            !isPeek && hovered && !isFly
              ? { transform: "rotate(-26deg) translateY(-4px)" }
              : undefined
          }
        >
          <ellipse cx="134" cy="96" rx="14" ry="25" transform="rotate(-14 134 96)" fill="url(#gabayWingGrad)" />
        </g>

        {/* Ear Tufts */}
        <path d="M36 50 C28 30, 42 25, 54 38 Z" fill="url(#gabayWingGrad)" />
        <path d="M124 50 C132 30, 118 25, 106 38 Z" fill="url(#gabayWingGrad)" />

        {/* Main 3D Spherical Body */}
        <rect x="30" y="34" width="100" height="102" rx="48" fill="url(#gabayBodyGrad)" />
        <ellipse cx="64" cy="50" rx="26" ry="12" fill="url(#gabayHighlight)" />

        {/* Cream Belly */}
        <ellipse cx="80" cy="105" rx="34" ry="27" fill="url(#gabayBellyGrad)" />

        {/* Amber Compass Medallion */}
        <circle cx="80" cy="110" r="12" fill="url(#gabayAmberGrad)" />
        <circle cx="80" cy="110" r="8.5" fill="#FFFBEB" fillOpacity="0.3" />
        <polygon points="80,101 83.5,110 80,119 76.5,110" fill="#FFFFFF" />
        <circle cx="80" cy="110" r="2.2" fill="#0F766E" />

        {/* Eye Plates */}
        <circle cx="62" cy="70" r="17" fill="#FFFFFF" stroke="#CCFBF1" strokeWidth="2" />
        <circle cx="98" cy="70" r="17" fill="#FFFFFF" stroke="#CCFBF1" strokeWidth="2" />

        {/* Eyes with Closed-Peek, Blink + Cursor Tracking */}
        {isPeek ? (
          <>
            <path
              d="M52 70 Q62 77 72 70"
              stroke="#0F766E"
              strokeWidth="4"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M88 70 Q98 77 108 70"
              stroke="#0F766E"
              strokeWidth="4"
              strokeLinecap="round"
              fill="none"
            />
          </>
        ) : isCelebrate || isFly ? (
          <>
            <path
              d="M53 71 Q62 61 71 71"
              stroke="#0F766E"
              strokeWidth="4"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M89 71 Q98 61 107 71"
              stroke="#0F766E"
              strokeWidth="4"
              strokeLinecap="round"
              fill="none"
            />
          </>
        ) : (
          <g className="origin-[80px_70px] animate-gabay-blink">
            <g
              className="transition-transform duration-150 ease-out"
              style={{ transform: `translate(${pupilX}px, ${pupilY}px)` }}
            >
              <circle cx="62" cy="70" r="9.5" fill="#134E4A" />
              <circle cx="62" cy="70" r="5.5" fill="#042F2E" />
              <circle cx="59" cy="66.5" r="2.8" fill="#FFFFFF" />
              <circle cx="65" cy="73" r="1.2" fill="#FFFFFF" fillOpacity="0.8" />

              <circle cx="98" cy="70" r="9.5" fill="#134E4A" />
              <circle cx="98" cy="70" r="5.5" fill="#042F2E" />
              <circle cx="95" cy="66.5" r="2.8" fill="#FFFFFF" />
              <circle cx="101" cy="73" r="1.2" fill="#FFFFFF" fillOpacity="0.8" />
            </g>
          </g>
        )}

        {/* Rosy Cheeks */}
        <ellipse cx="46" cy="82" rx="6" ry="3.5" fill="#F9A8D4" fillOpacity="0.6" />
        <ellipse cx="114" cy="82" rx="6" ry="3.5" fill="#F9A8D4" fillOpacity="0.6" />

        {/* 3D Amber Beak */}
        <path d="M73 76 Q80 73 87 76 L80 86 Z" fill="url(#gabayAmberGrad)" />

        {/* Amber Feet (tuck slightly when flying) */}
        <g
          className="transition-transform duration-300"
          style={{ transform: isFly ? "translateY(-4px)" : "translateY(0px)" }}
        >
          <ellipse cx="64" cy="136" rx="10" ry="5" fill="url(#gabayAmberGrad)" />
          <ellipse cx="96" cy="136" rx="10" ry="5" fill="url(#gabayAmberGrad)" />
        </g>

        {/* Foreground Peek Wings (drawn ON TOP of face/eyes when typing password) */}
        <g
          className={cn(
            "transition-all duration-300 ease-out",
            isPeek ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6 pointer-events-none"
          )}
        >
          <ellipse
            cx="57"
            cy="72"
            rx="16"
            ry="23"
            transform="rotate(28 57 72)"
            fill="url(#gabayWingGrad)"
            stroke="#CCFBF1"
            strokeWidth="1.5"
          />
          <ellipse
            cx="103"
            cy="72"
            rx="16"
            ry="23"
            transform="rotate(-28 103 72)"
            fill="url(#gabayWingGrad)"
            stroke="#CCFBF1"
            strokeWidth="1.5"
          />
        </g>

        {/* Sparkle Stars when Flying */}
        {isFly && (
          <>
            <circle cx="24" cy="38" r="3" fill="#F59E0B" />
            <circle cx="136" cy="34" r="3.5" fill="#2DD4BF" />
            <circle cx="144" cy="62" r="2.2" fill="#F59E0B" />
          </>
        )}
      </svg>
    </Wrapper>
  );
}
