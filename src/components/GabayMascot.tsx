"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

export type MascotMood =
  | "idle"
  | "curious"
  | "peek"
  | "celebrate"
  | "fly"
  | "angry"
  | "dragon"
  | "flutter"
  | "quirky"
  | "playful";

type Behavior = "fly" | "angry" | "dragon" | "flutter" | "quirky" | "playful";

const BEHAVIORS: Behavior[] = ["fly", "angry", "dragon", "flutter", "quirky", "playful"];
const IDLE_BEHAVIORS: Behavior[] = ["flutter", "quirky", "playful"];

const SAYS: Record<Behavior, string[]> = {
  fly: [""],
  angry: ["GRR!", "hmph!", "!!!", "not today."],
  dragon: ["ROAR!", "RAWR!", "I am a dragon."],
  flutter: [""],
  quirky: ["?!", "boop", "bzzt", "uhh...", "hoo?"],
  playful: ["wheee!", "hehe", "catch me!", "boing!"],
};

interface Plan {
  frames: Keyframe[];
  duration: number;
  bubble: { x: number; y: number };
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** Build the keyframes for one behaviour. Everything is relative to the owl's home spot. */
function buildPlan(kind: Behavior, size: number, left: number, top: number, vw: number, vh: number): Plan {
  const pad = 12;
  const T = (x: number, y: number, r = 0, sx = 1, sy = sx) =>
    `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${r}deg) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;

  if (kind === "fly") {
    const big = clamp(96 / size, 1.4, 2.2);
    const span = size * big;
    const cx = (x: number) => clamp(x, pad, vw - span - pad);
    const cy = (y: number) => clamp(y, pad, vh - span - pad);
    const stops: Array<[number, number]> = [
      [left, top],
      [cx(left + vw * 0.16), cy(top - vh * 0.2)],
      [cx(vw * 0.5), cy(vh * 0.12)],
      [cx(vw * 0.78), cy(vh * 0.24)],
      [cx(vw * 0.6), cy(vh * 0.46)],
      [cx(vw * 0.3), cy(vh * 0.3)],
      [cx(left + vw * 0.06), cy(top - vh * 0.08)],
      [left, top],
    ];
    const frames = stops.map(([x, y], i) => {
      const prev = stops[Math.max(0, i - 1)];
      const dir = Math.sign(x - prev[0]);
      const end = i === 0 || i === stops.length - 1;
      return {
        offset: i / (stops.length - 1),
        transform: T(x - left, y - top, end ? 0 : dir * 12, end ? 1 : big),
      } as Keyframe;
    });
    return { frames, duration: 3400, bubble: { x: 0, y: 0 } };
  }

  const sc = kind === "dragon" ? clamp(170 / size, 2, 3.6) : clamp(120 / size, 1.5, 3);
  const span = size * sc;
  const grow = (span - size) / 2;
  const hop = kind === "playful" ? span * 0.35 : 0;
  const nx = clamp(left, pad + grow, vw - span - pad + grow) - left;
  const ny = clamp(top, pad + grow + hop * 1.4, vh - span - pad + grow) - top;
  const home = { offset: 0, transform: T(0, 0) } as Keyframe;
  const back = { offset: 1, transform: T(0, 0, kind === "quirky" || kind === "playful" ? 360 : 0) } as Keyframe;
  const k = (offset: number, x: number, y: number, r = 0, sx = 1, sy = sx) =>
    ({ offset, transform: T(x, y, r, sx, sy) }) as Keyframe;
  const bubble = { x: clamp(left + nx + size / 2, 60, vw - 60), y: Math.max(48, top + ny - grow - hop * 1.4 - 6) };

  let frames: Keyframe[] = [];
  let duration = 3000;

  if (kind === "angry") {
    duration = 2800;
    frames = [home, k(0.1, nx, ny, 0, sc)];
    for (let i = 0; i < 16; i++) {
      const dir = i % 2 ? 1 : -1;
      frames.push(k(0.14 + i * 0.045, nx + dir * 4, ny, dir * 3, sc * (1 + 0.03 * (i % 3))));
    }
    frames.push(k(0.9, nx, ny, 0, sc), back);
  } else if (kind === "dragon") {
    duration = 4800;
    frames = [
      home,
      k(0.07, nx, ny, 0, sc * 1.3),
      k(0.13, nx, ny, 0, sc),
      k(0.3, nx, ny - 6, -4, sc),
      k(0.45, nx, ny + 4, 4, sc),
      k(0.6, nx, ny - 6, -3, sc),
      k(0.75, nx, ny + 3, 3, sc),
      k(0.88, nx, ny, 0, sc),
      k(0.93, nx, ny, 0, sc * 1.2),
      back,
    ];
  } else if (kind === "flutter") {
    duration = 2600;
    frames = [
      home,
      k(0.14, nx, ny - 4, 0, sc),
      k(0.3, nx, ny - 8, 0, sc),
      k(0.45, nx, ny - 2, 0, sc),
      k(0.6, nx, ny - 8, 0, sc),
      k(0.75, nx, ny - 2, 0, sc),
      k(0.88, nx, ny, 0, sc),
      back,
    ];
  } else if (kind === "quirky") {
    duration = 3600;
    frames = [
      home,
      k(0.08, nx, ny, 0, sc),
      k(0.18, nx, ny, -16, sc * 1.08, sc * 0.92),
      k(0.3, nx, ny, 14, sc * 0.94, sc * 1.06),
      k(0.42, nx, ny, -10, sc * 1.06, sc * 0.94),
      k(0.52, nx, ny, 0, sc),
      k(0.78, nx, ny, 360, sc),
      k(0.88, nx, ny, 360, sc),
      back,
    ];
  } else {
    duration = 3600;
    frames = [
      home,
      k(0.08, nx, ny, 0, sc),
      k(0.18, nx, ny - hop, 0, sc * 0.95, sc * 1.08),
      k(0.28, nx, ny, 0, sc * 1.12, sc * 0.88),
      k(0.38, nx, ny - hop, 0, sc * 0.95, sc * 1.08),
      k(0.48, nx, ny, 0, sc * 1.12, sc * 0.88),
      k(0.6, nx, ny - hop * 1.4, 180, sc),
      k(0.72, nx, ny - hop * 0.4, 360, sc),
      k(0.8, nx, ny, 360, sc * 1.12, sc * 0.88),
      k(0.9, nx, ny, 360, sc),
      back,
    ];
  }
  return { frames, duration, bubble };
}

interface Act {
  kind: Behavior;
  left: number;
  top: number;
  size: number;
  say: string;
  plan: Plan;
}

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
  const [act, setAct] = useState<Act | null>(null);
  const homeRef = useRef<HTMLElement | null>(null);
  const flierRef = useRef<HTMLDivElement | null>(null);
  const busyRef = useRef(false);
  const lastRef = useRef<Behavior | null>(null);

  const effectiveMood: MascotMood = act ? act.kind : mood;
  const isPeek = effectiveMood === "peek";
  const isCelebrate = effectiveMood === "celebrate";
  const isCurious = effectiveMood === "curious";
  const isFly = effectiveMood === "fly";
  const isAngry = effectiveMood === "angry";
  const isDragon = effectiveMood === "dragon";
  const isFlutter = effectiveMood === "flutter";
  const isQuirky = effectiveMood === "quirky";
  const isPlayful = effectiveMood === "playful";

  const pupilX = isCurious ? 2 : lookX;
  const pupilY = isCurious ? 2 : lookY;

  const startBehavior = (pool: Behavior[]) => {
    if (busyRef.current) return;
    const rect = homeRef.current?.getBoundingClientRect();
    if (!rect) return;
    const options = pool.filter((b) => b !== lastRef.current);
    const kind = options[Math.floor(Math.random() * options.length)] ?? pool[0];
    lastRef.current = kind;
    const says = SAYS[kind];
    busyRef.current = true;
    setAct({
      kind,
      left: rect.left,
      top: rect.top,
      size: rect.width,
      say: says[Math.floor(Math.random() * says.length)],
      plan: buildPlan(kind, rect.width, rect.left, rect.top, window.innerWidth, window.innerHeight),
    });
  };

  const handleClick = () => {
    if (!interactive) return;
    onInteract?.();
    startBehavior(BEHAVIORS);
  };

  // Every behaviour plays in a fixed top layer so sidebars and cards can never
  // clip or cover it, then the owl lands back exactly where it started.
  useEffect(() => {
    if (!act || !flierRef.current) return;
    const anim = flierRef.current.animate(act.plan.frames, {
      duration: act.plan.duration,
      easing: "ease-in-out",
      fill: "forwards",
    });
    anim.onfinish = () => {
      busyRef.current = false;
      setAct(null);
    };
    return () => {
      anim.cancel();
      busyRef.current = false;
    };
  }, [act]);

  // Now and then a small spontaneous quirk, so the owl feels alive.
  useEffect(() => {
    if (!interactive) return;
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      timer = setTimeout(() => {
        if (!document.hidden) startBehavior(IDLE_BEHAVIORS);
        schedule();
      }, 30000 + Math.random() * 40000);
    };
    schedule();
    return () => clearTimeout(timer);
  }, [interactive]);

  const bodyTiltStyle =
    size === "lg" && !isFly
      ? {
          transform: `rotate(${(lookX * 1.4).toFixed(1)}deg) translate(${(lookX * 0.8).toFixed(1)}px, ${(lookY * 0.6).toFixed(1)}px)`,
        }
      : undefined;

  const art = (
    <svg
      viewBox="0 0 160 160"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={bodyTiltStyle}
      className="w-full h-full overflow-visible drop-shadow-[0_14px_20px_rgba(15,118,110,0.28)] transition-transform duration-200 ease-out"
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
        <radialGradient id="gabayDragonBody" cx="38%" cy="30%" r="68%">
          <stop offset="0%" stopColor="#FB923C" />
          <stop offset="50%" stopColor="#DC2626" />
          <stop offset="100%" stopColor="#7F1D1D" />
        </radialGradient>
        <radialGradient id="gabayDragonBelly" cx="45%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#FEF3C7" />
          <stop offset="70%" stopColor="#FCD34D" />
          <stop offset="100%" stopColor="#F59E0B" />
        </radialGradient>
        <linearGradient id="gabayDragonWing" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#EF4444" />
          <stop offset="60%" stopColor="#B91C1C" />
          <stop offset="100%" stopColor="#7F1D1D" />
        </linearGradient>
        <linearGradient id="gabayFlameGrad" x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="50%" stopColor="#F97316" />
          <stop offset="100%" stopColor="#DC2626" />
        </linearGradient>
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
            : isFly || isCelebrate || isFlutter || isDragon
            ? "animate-gabay-flap-fast-left"
            : "animate-gabay-flap-left"
        )}
        style={
          !isPeek && hovered && !isFly
            ? { transform: "rotate(26deg) translateY(-4px)" }
            : undefined
        }
      >
        {isDragon ? (
            <path d="M38 80 L-18 34 Q-8 58 -14 74 Q2 72 6 86 Q14 82 18 98 Q26 94 34 108 Z" fill="url(#gabayDragonWing)" />
          ) : (
            <ellipse cx="26" cy="96" rx="14" ry="25" transform="rotate(14 26 96)" fill="url(#gabayWingGrad)" />
          )}
      </g>

      {/* Right Wing (resting/flapping behind body, hidden when covering eyes) */}
      <g
        className={cn(
          "origin-[124px_86px] transition-all duration-300 ease-out",
          isPeek
            ? "opacity-0 scale-90"
            : isFly || isCelebrate || isFlutter || isDragon
            ? "animate-gabay-flap-fast-right"
            : "animate-gabay-flap-right"
        )}
        style={
          !isPeek && hovered && !isFly
            ? { transform: "rotate(-26deg) translateY(-4px)" }
            : undefined
        }
      >
        {isDragon ? (
            <path d="M122 80 L178 34 Q168 58 174 74 Q158 72 154 86 Q146 82 142 98 Q134 94 126 108 Z" fill="url(#gabayDragonWing)" />
          ) : (
            <ellipse cx="134" cy="96" rx="14" ry="25" transform="rotate(-14 134 96)" fill="url(#gabayWingGrad)" />
          )}
      </g>

      {/* Ear Tufts */}
      {isDragon ? (
          <>
            <path d="M44 46 C34 24, 28 14, 18 6 C36 10, 50 24, 58 42 Z" fill="url(#gabayAmberGrad)" />
            <path d="M116 46 C126 24, 132 14, 142 6 C124 10, 110 24, 102 42 Z" fill="url(#gabayAmberGrad)" />
            <path d="M68 38 L73 24 L80 36 L87 24 L92 38 Z" fill="#F59E0B" />
          </>
        ) : (
          <>
            <path d="M36 50 C28 30, 42 25, 54 38 Z" fill="url(#gabayWingGrad)" />
      <path d="M124 50 C132 30, 118 25, 106 38 Z" fill="url(#gabayWingGrad)" />
          </>
        )}

      {/* Main 3D Spherical Body */}
      <rect x="30" y="34" width="100" height="102" rx="48" fill={isDragon ? "url(#gabayDragonBody)" : "url(#gabayBodyGrad)"} />
      <ellipse cx="64" cy="50" rx="26" ry="12" fill="url(#gabayHighlight)" />
        {isAngry && <rect x="30" y="34" width="100" height="102" rx="48" fill="#DC2626" fillOpacity="0.38" />}

      {/* Cream Belly */}
      <ellipse cx="80" cy="105" rx="34" ry="27" fill={isDragon ? "url(#gabayDragonBelly)" : "url(#gabayBellyGrad)"} />

      {/* Amber Compass Medallion */}
      <circle cx="80" cy="110" r="12" fill="url(#gabayAmberGrad)" />
      <circle cx="80" cy="110" r="8.5" fill="#FFFBEB" fillOpacity="0.3" />
      <polygon points="80,101 83.5,110 80,119 76.5,110" fill="#FFFFFF" />
      <circle cx="80" cy="110" r="2.2" fill="#0F766E" />

      {/* Eye Plates */}
      <circle cx="62" cy="70" r="17" fill={isDragon ? "#FDE68A" : "#FFFFFF"} stroke="#CCFBF1" strokeWidth="2" />
      <circle cx="98" cy="70" r="17" fill={isDragon ? "#FDE68A" : "#FFFFFF"} stroke="#CCFBF1" strokeWidth="2" />

      {/* Eyes with Closed-Peek, Blink + Cursor Tracking */}
      {isAngry || isDragon ? (
          <>
            {isDragon ? (
              <>
                <ellipse cx="62" cy="71" rx="3" ry="12" fill="#1F0A0A" />
                <ellipse cx="98" cy="71" rx="3" ry="12" fill="#1F0A0A" />
              </>
            ) : (
              <>
                <circle cx="65" cy="74" r="7" fill="#134E4A" />
                <circle cx="95" cy="74" r="7" fill="#134E4A" />
                <circle cx="63" cy="71.5" r="2" fill="#FFFFFF" />
                <circle cx="93" cy="71.5" r="2" fill="#FFFFFF" />
              </>
            )}
            <path d="M42 50 L76 65" stroke={isDragon ? "#7F1D1D" : "#042F2E"} strokeWidth="6" strokeLinecap="round" />
            <path d="M118 50 L84 65" stroke={isDragon ? "#7F1D1D" : "#042F2E"} strokeWidth="6" strokeLinecap="round" />
          </>
        ) : isQuirky ? (
          <>
            <circle cx="72" cy="70" r="9.5" fill="#134E4A" />
            <circle cx="88" cy="70" r="9.5" fill="#134E4A" />
            <circle cx="70" cy="67" r="2.8" fill="#FFFFFF" />
            <circle cx="86" cy="67" r="2.8" fill="#FFFFFF" />
          </>
        ) : isPlayful ? (
          <>
            <circle cx="62" cy="70" r="9.5" fill="#134E4A" />
            <circle cx="59" cy="66.5" r="2.8" fill="#FFFFFF" />
            <path d="M89 71 Q98 61 107 71" stroke="#0F766E" strokeWidth="4" strokeLinecap="round" fill="none" />
          </>
        ) : isPeek ? (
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
      <ellipse cx="46" cy="82" rx="6" ry="3.5" fill={isAngry ? "#EF4444" : "#F9A8D4"} fillOpacity={isAngry ? 0.75 : 0.6} />
      <ellipse cx="114" cy="82" rx="6" ry="3.5" fill={isAngry ? "#EF4444" : "#F9A8D4"} fillOpacity={isAngry ? 0.75 : 0.6} />

      {/* 3D Amber Beak */}
      <path d="M73 76 Q80 73 87 76 L80 86 Z" fill="url(#gabayAmberGrad)" />

        {(isQuirky || isPlayful) && (
          <path d="M75 85 Q80 101 85 85 Z" fill="#F472B6" stroke="#BE185D" strokeWidth="1" strokeLinejoin="round" />
        )}

        {isDragon && (
          <g className="animate-gabay-flame">
            <path d="M80 90 C60 108 66 136 80 158 C94 136 100 108 80 90 Z" fill="url(#gabayFlameGrad)" />
            <path d="M80 100 C72 112 74 128 80 142 C86 128 88 112 80 100 Z" fill="#FEF08A" />
          </g>
        )}

        {isDragon && (
          <>
            <circle cx="30" cy="70" r="14" fill="#E5E7EB" className="animate-gabay-puff" />
            <circle cx="130" cy="70" r="14" fill="#E5E7EB" className="animate-gabay-puff" style={{ animationDelay: "0.05s" }} />
            <circle cx="80" cy="40" r="16" fill="#F3F4F6" className="animate-gabay-puff" style={{ animationDelay: "0.1s" }} />
            <circle cx="52" cy="120" r="12" fill="#E5E7EB" className="animate-gabay-puff" style={{ animationDelay: "0.08s" }} />
            <circle cx="108" cy="120" r="12" fill="#E5E7EB" className="animate-gabay-puff" style={{ animationDelay: "0.12s" }} />
          </>
        )}

        {isAngry && (
          <>
            <circle cx="38" cy="40" r="6" fill="#FCA5A5" className="animate-gabay-steam" />
            <circle cx="122" cy="40" r="6" fill="#FCA5A5" className="animate-gabay-steam" style={{ animationDelay: "0.35s" }} />
            <circle cx="30" cy="54" r="4" fill="#FECACA" className="animate-gabay-steam" style={{ animationDelay: "0.7s" }} />
            <circle cx="130" cy="54" r="4" fill="#FECACA" className="animate-gabay-steam" style={{ animationDelay: "0.55s" }} />
          </>
        )}

        {isPlayful && (
          <>
            <text x="120" y="30" fontSize="18" fill="#F472B6" className="animate-gabay-drift">♥</text>
            <text x="22" y="42" fontSize="14" fill="#F59E0B" className="animate-gabay-drift" style={{ animationDelay: "0.5s" }}>✦</text>
            <text x="138" y="58" fontSize="12" fill="#2DD4BF" className="animate-gabay-drift" style={{ animationDelay: "1s" }}>♥</text>
          </>
        )}

        {isFlutter && (
          <>
            <ellipse cx="10" cy="96" rx="3" ry="6" fill="#2DD4BF" className="animate-gabay-drift" />
            <ellipse cx="150" cy="92" rx="3" ry="6" fill="#2DD4BF" className="animate-gabay-drift" style={{ animationDelay: "0.6s" }} />
            <ellipse cx="4" cy="76" rx="2.4" ry="5" fill="#99F6E4" className="animate-gabay-drift" style={{ animationDelay: "1.1s" }} />
          </>
        )}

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
  );

  const Wrapper = interactive ? "button" : "div";

  return (
    <>
    <Wrapper
      ref={homeRef as React.Ref<never>}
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
        act
          ? ""
          : size === "lg" || size === "md"
          ? "animate-gabay-float"
          : "",
        className
      )}
    >
      <span className={cn("block w-full h-full", act && "invisible")}>{art}</span>
    </Wrapper>
    {act &&
      typeof document !== "undefined" &&
      createPortal(
        <>
          <div
            ref={flierRef}
            aria-hidden="true"
            className="fixed z-[9999] pointer-events-none"
            style={{ left: act.left, top: act.top, width: act.size, height: act.size, transformOrigin: "center" }}
          >
            {art}
          </div>
          {act.say && (
            <div
              aria-hidden="true"
              className="fixed z-[9999] pointer-events-none"
              style={{ left: act.plan.bubble.x, top: act.plan.bubble.y, transform: "translate(-50%, -100%)" }}
            >
              <span className="animate-gabay-bubble block px-gutter-md py-gutter-xs rounded-full bg-white text-slate-900 shadow-lg ring-1 ring-black/10 font-label text-label-lg whitespace-nowrap">
                {act.say}
              </span>
            </div>
          )}
        </>,
        document.body
      )}
    </>
  );
}
