import type { CSSProperties } from "react";
import type { LetterDesign } from "./types";

export const THEMES = {
  blush: { label: "Blush", paper: "#fde8ec", ink: "#5b1f2e", accent: "#c2476a" },
  cream: { label: "Cream", paper: "#fbf4e4", ink: "#3d3226", accent: "#9a6b34" },
  lavender: { label: "Lavender", paper: "#eee8fb", ink: "#33284f", accent: "#7a5cc0" },
  sage: { label: "Sage", paper: "#e7f0e4", ink: "#24372a", accent: "#4d7c5a" },
  sky: { label: "Sky", paper: "#e3f0fb", ink: "#1f3550", accent: "#3b7bbf" },
  kraft: { label: "Kraft", paper: "#d8bd93", ink: "#352312", accent: "#7c3f1d" },
  cherry: { label: "Cherry", paper: "#8e1f3b", ink: "#fff1f4", accent: "#ffc2d1" },
  midnight: { label: "Midnight", paper: "#171b34", ink: "#eef0ff", accent: "#f2c879" },
} as const;

export const FONTS = {
  script: { label: "Script", family: "var(--font-letter-script), cursive", size: 25 },
  hand: { label: "Handwritten", family: "var(--font-letter-hand), cursive", size: 23 },
  serif: { label: "Serif", family: "Georgia, 'Times New Roman', serif", size: 18 },
  sans: { label: "Clean", family: "var(--font-inter), system-ui, sans-serif", size: 16 },
  typewriter: { label: "Typewriter", family: "'Courier New', Courier, monospace", size: 16 },
} as const;

export const PATTERNS = { none: "Plain", hearts: "Hearts", dots: "Dots", lines: "Lined", grid: "Grid" } as const;
export const FRAMES = { polaroid: "Polaroid", rounded: "Rounded", plain: "Full" } as const;
export const STICKERS = ["❤️", "💕", "🌹", "🌷", "🌸", "✨", "🌙", "⭐", "🦋", "🎂", "🎄", "🎀", "💌", "🧸", "🐾", "☕"];

export const DEFAULT_DESIGN: LetterDesign = {
  theme: "blush",
  paper: "",
  ink: "",
  font: "script",
  align: "left",
  pattern: "hearts",
  frame: "polaroid",
  stickers: [],
};

const HEX = /^#[0-9a-f]{6}$/i;

export function colorsFor(design: LetterDesign) {
  const theme = THEMES[design.theme as keyof typeof THEMES] ?? THEMES.blush;
  return {
    paper: HEX.test(design.paper) ? design.paper : theme.paper,
    ink: HEX.test(design.ink) ? design.ink : theme.ink,
    accent: theme.accent,
  };
}

function patternStyle(pattern: string, accent: string): CSSProperties {
  const faint = `${accent}2e`;
  if (pattern === "dots") return { backgroundImage: `radial-gradient(${faint} 2px, transparent 2px)`, backgroundSize: "22px 22px" };
  if (pattern === "lines") return { backgroundImage: `repeating-linear-gradient(transparent 0 31px, ${faint} 31px 32px)` };
  if (pattern === "grid") {
    return {
      backgroundImage: `linear-gradient(${faint} 1px, transparent 1px), linear-gradient(90deg, ${faint} 1px, transparent 1px)`,
      backgroundSize: "26px 26px",
    };
  }
  if (pattern === "hearts") {
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='56' height='56'><path d='M14 22C6 17 5 9 10 8c2.5-.5 4 1.5 4 3 0-1.500 1.500-3.500 4-3 5 1 4 9-4 14z' fill='${faint}'/></svg>`;
    return { backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(svg)}")` };
  }
  return {};
}

export function paperStyle(design: LetterDesign): CSSProperties {
  const { paper, ink, accent } = colorsFor(design);
  return { backgroundColor: paper, color: ink, ...patternStyle(design.pattern, accent) };
}

export function fontStyle(design: LetterDesign) {
  return FONTS[design.font as keyof typeof FONTS] ?? FONTS.script;
}
