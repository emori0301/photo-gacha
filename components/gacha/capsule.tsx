import type { Rarity } from "@/lib/constants/rarity";
import { cn } from "@/lib/utils";

const TOP: Record<Rarity, string> = {
  N: "#a9b0b6",
  R: "#1c7a4c",
  SR: "#2160c4",
  SSR: "#d3a340",
  UR: "url(#capsule-holo)",
};

/** 上半分の色でレア度を匂わせるカプセル。中に写真の白いふちが少し透けて見える */
export function Capsule({
  rarity,
  opening = false,
  className,
}: {
  rarity: Rarity;
  opening?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 80 80"
      aria-hidden="true"
      className={cn("overflow-visible", className)}
    >
      <defs>
        <linearGradient id="capsule-holo" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#7fe3d4" />
          <stop offset=".3" stopColor="#a9c8ff" />
          <stop offset=".55" stopColor="#ffb6d5" />
          <stop offset=".8" stopColor="#ffe08a" />
          <stop offset="1" stopColor="#9ff0bd" />
        </linearGradient>
      </defs>
      <g
        className={opening ? "capsule-bottom-open" : undefined}
        style={{ transformOrigin: "40px 40px" }}
      >
        <path d="M5 41h70a35 35 0 0 1-70 0Z" fill="#fff" />
        <path
          d="M16 58a30 30 0 0 0 48 0"
          stroke="#c9cfd3"
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
        />
      </g>
      <g
        className={opening ? "capsule-top-open" : undefined}
        style={{ transformOrigin: "40px 40px" }}
      >
        <path d="M5 40a35 35 0 0 1 70 0Z" fill={TOP[rarity]} />
        <rect x="4" y="38" width="72" height="4" rx="2" fill="#1a1c1e" />
        <path
          d="M17 28a25 25 0 0 1 11-12"
          stroke="#fff"
          strokeWidth="4.5"
          strokeLinecap="round"
          fill="none"
          opacity=".8"
        />
      </g>
    </svg>
  );
}
