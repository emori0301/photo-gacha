"use client";

import Image from "next/image";
import { CapsuleMark } from "@/components/shell/logo";
import { CARDS_PER_PULL, PACK_OPEN_COST } from "@/lib/constants/points";
import type { Rarity } from "@/lib/constants/rarity";
import { cn } from "@/lib/utils";
import { Capsule } from "./capsule";

export type MachinePhase = "idle" | "turning" | "capsule" | "opening";

// ケースに積もったカプセル（固定配置にしてハイドレーションのズレを防ぐ）。奥の段から順に重ねる
const PILE = [
  { x: -6, y: 12, r: 32, c: "#f0b429" },
  { x: 88, y: 8, r: -28, c: "var(--color-red)" },
  { x: 2, y: 36, r: -14, c: "#2f353a" },
  { x: 21, y: 30, r: 40, c: "#3a7bd5" },
  { x: 41, y: 33, r: -52, c: "var(--color-red)" },
  { x: 61, y: 29, r: 18, c: "#f0b429" },
  { x: 81, y: 36, r: -36, c: "#3a7bd5" },
  { x: -7, y: 60, r: 14, c: "var(--color-red)" },
  { x: 11, y: 64, r: -62, c: "#f0b429" },
  { x: 30, y: 60, r: 22, c: "var(--color-red)" },
  { x: 50, y: 64, r: -18, c: "#2f353a" },
  { x: 69, y: 60, r: 66, c: "var(--color-red)" },
  { x: 88, y: 63, r: 8, c: "#f0b429" },
];

/**
 * ガチャの台。上のケースの台紙にパックの写真を大きく見せ、下の段でハンドルを回す。
 * 操作の案内と読み上げは台の外の大きなボタンが受け持つので、取り出し口のカプセルは指でも押せるだけの近道にする。
 */
export function GachaMachine({
  pack,
  caption,
  price = `1回 ${PACK_OPEN_COST}pt・${CARDS_PER_PULL}枚`,
  phase,
  best,
  canTurn,
  onTurn,
  onOpenCapsule,
}: {
  pack: { name: string; thumbnailUrl: string | null };
  caption: React.ReactNode;
  price?: string;
  phase: MachinePhase;
  best: Rarity | null;
  canTurn: boolean;
  onTurn: () => void;
  onOpenCapsule: () => void;
}) {
  const hasCapsule = (phase === "capsule" || phase === "opening") && best;

  return (
    <div className="mx-auto w-full max-w-[320px] select-none lg:max-w-[360px]">
      {/* ふた */}
      <div aria-hidden className="mx-1.5 h-3.5 rounded-t-xl bg-red" />
      {/*
       * 透明なケース。カプセルの手前に台紙を立てる。
       * 小さいスマホでも「回す」ボタンがスクロールなしで見えるよう、画面が低いときはここを縮める
       */}
      <div className="relative mx-1.5 h-[clamp(168px,calc(100svh-452px),262px)] overflow-hidden lg:h-[300px] border-white border-x-[5px] bg-[#d3dade]">
        <div
          aria-hidden
          className={cn(
            "absolute inset-x-0 bottom-0 h-[56%]",
            phase === "turning" && "globe-shaking",
          )}
        >
          {PILE.map((c) => (
            <span
              key={`${c.x}-${c.y}`}
              className="absolute w-[20%]"
              style={{
                left: `${c.x}%`,
                top: `${c.y}%`,
                transform: `rotate(${c.r}deg)`,
              }}
            >
              <CapsuleMark top={c.c} className="size-full" />
            </span>
          ))}
        </div>
        <div className="absolute inset-x-5 top-2.5 bottom-[19%] flex flex-col overflow-hidden rounded-sm bg-white shadow-[0_2px_5px_rgb(26_28_30/0.28)]">
          <div className="relative min-h-0 flex-1 bg-paper-2">
            {pack.thumbnailUrl ? (
              <Image
                key={pack.thumbnailUrl}
                src={pack.thumbnailUrl}
                alt=""
                fill
                priority
                sizes="340px"
                className="object-cover"
              />
            ) : (
              <CapsuleMark className="absolute inset-0 m-auto size-20" />
            )}
          </div>
          <div className="px-3 pt-2 pb-2">
            <p className="truncate font-extrabold text-[17px] leading-tight">
              {pack.name}
            </p>
            <p className="mt-0.5 truncate text-ink-2 text-xs">{caption}</p>
          </div>
        </div>
      </div>

      {/* 本体。左に取り出し口、右にハンドル */}
      <div className="rounded-t-md rounded-b-2xl bg-red px-4 pt-3.5 pb-4">
        <div className="flex items-center gap-4">
          <div className="min-w-0 flex-1">
            <p className="rounded-md bg-white py-1 text-center font-bold text-xs leading-tight">
              {price}
            </p>
            <div className="relative mt-2 h-[70px] rounded-t-lg rounded-b-[34px] bg-red-deep">
              <div className="absolute inset-x-2 top-2 bottom-2 rounded-t-md rounded-b-[27px] bg-[#4a0f07]" />
              {hasCapsule && (
                <button
                  type="button"
                  // 同じ操作のボタンが台の下にあるので、読み上げとキー操作の対象からは外す
                  aria-hidden
                  tabIndex={-1}
                  onClick={onOpenCapsule}
                  className={cn(
                    "absolute inset-x-0 bottom-1 mx-auto size-[68px]",
                    phase === "capsule" && "capsule-drop",
                  )}
                >
                  <Capsule
                    rarity={best}
                    opening={phase === "opening"}
                    className={cn(
                      "size-full",
                      phase === "capsule" && "capsule-idle",
                    )}
                  />
                </button>
              )}
            </div>
          </div>
          <button
            type="button"
            aria-hidden
            tabIndex={-1}
            onClick={onTurn}
            disabled={!canTurn}
            className="group relative size-[104px] shrink-0 rounded-full disabled:cursor-not-allowed"
          >
            <Knob turning={phase === "turning"} />
          </button>
        </div>
      </div>
    </div>
  );
}

/** ハンドル。まわりの矢印は止めたまま、中のつまみだけを回す */
function Knob({ turning }: { turning: boolean }) {
  return (
    <>
      <svg
        viewBox="0 0 104 104"
        aria-hidden="true"
        className="absolute inset-0 size-full"
      >
        <circle cx="52" cy="52" r="52" fill="#fff" />
        <g
          fill="none"
          stroke="#9aa1a7"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M22 20.5a43.5 43.5 0 0 1 52-6" />
          <path d="m67.5 7.8 7.2 6.8-9.4 3.4" />
          <path d="M82 83.5a43.5 43.5 0 0 1-52 6" />
          <path d="m36.5 96.2-7.2-6.8 9.4-3.4" />
        </g>
      </svg>
      <svg
        viewBox="0 0 104 104"
        aria-hidden="true"
        className={cn(
          "absolute inset-0 size-full transition-transform duration-200 group-enabled:group-hover:rotate-[24deg]",
          turning && "knob-turning",
        )}
      >
        <circle cx="52" cy="52" r="33" fill="#e3e6e8" />
        {/* 指でつまむ横棒 */}
        <circle cx="52" cy="52" r="19" fill="#1a1c1e" />
        <rect x="16" y="40.5" width="72" height="23" rx="11.5" fill="#1a1c1e" />
        <rect
          x="24"
          y="44.5"
          width="56"
          height="3"
          rx="1.5"
          fill="#fff"
          opacity=".3"
        />
      </svg>
    </>
  );
}
