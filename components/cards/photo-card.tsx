"use client";

import Image from "next/image";
import type * as React from "react";
import { useTilt } from "@/hooks/use-tilt";
import type { Rarity } from "@/lib/constants/rarity";
import { cn } from "@/lib/utils";
import { RarityMark } from "./rarity";

export type CardData = {
  name: string;
  imageUrl: string;
  rarity: Rarity;
};

/**
 * 写真カード。幅は親要素に合わせ、余白と文字はカードの幅に比例する。
 * compact は小さく並べるとき用で、名前を省いて写真を大きく見せる。
 */
export function PhotoCard({
  card,
  tilt = true,
  strong = false,
  compact = false,
  badge,
  sizes = "(min-width: 1024px) 200px, 45vw",
  priority,
  className,
  unoptimized,
  children,
}: {
  card: CardData;
  tilt?: boolean;
  /** 大きく見せるとき。傾きを強くする */
  strong?: boolean;
  compact?: boolean;
  badge?: React.ReactNode;
  sizes?: string;
  priority?: boolean;
  className?: string;
  unoptimized?: boolean;
  /** カードの表面に重ねる演出 */
  children?: React.ReactNode;
}) {
  const t = useTilt<HTMLDivElement>(strong ? 12 : 9);
  const { rarity } = card;
  const shiny = rarity !== "N" && rarity !== "R";
  const ur = rarity === "UR";
  return (
    <div className="@container w-full">
      <div
        ref={t.ref}
        data-rarity={rarity}
        onPointerMove={tilt ? t.onPointerMove : undefined}
        onPointerLeave={tilt ? t.onPointerLeave : undefined}
        className={cn(
          "photo-card relative flex aspect-5/7 w-full flex-col overflow-hidden rounded-[5cqw] p-[4.5cqw]",
          !compact && "pb-0",
          className,
        )}
      >
        {/* UR は黒いカードのふちにホログラムの箔が入る */}
        {ur && (
          <span
            aria-hidden
            className="holo absolute inset-[1.6cqw] rounded-[3.8cqw]"
          />
        )}
        {ur && (
          <span
            aria-hidden
            className="absolute inset-[2.8cqw] rounded-[2.8cqw] bg-[#15171a]"
          />
        )}
        <div
          className={cn(
            "relative w-full overflow-hidden rounded-[1.6cqw] bg-paper-2",
            compact ? "h-full" : "aspect-4/5",
          )}
        >
          <Image
            src={card.imageUrl}
            alt={card.name}
            fill
            sizes={sizes}
            priority={priority}
            unoptimized={unoptimized}
            className="object-cover"
            draggable={false}
          />
          {badge && (
            <div className="absolute top-[2cqw] right-[2cqw]">{badge}</div>
          )}
          {compact && (
            <span
              className={cn(
                "absolute bottom-0 left-0 rounded-tr-[2cqw] px-[4cqw] py-[3cqw]",
                ur ? "bg-[#15171a]" : "bg-white",
              )}
            >
              <RarityMark
                rarity={rarity}
                onDark
                className="block text-[max(10px,9cqw)]"
              />
            </span>
          )}
        </div>
        {!compact && (
          <div
            className={cn(
              "relative flex min-h-0 flex-1 items-center gap-[3cqw] px-[1.5cqw] pb-[1cqw]",
              ur ? "text-white" : "text-ink",
            )}
          >
            <p
              className="min-w-0 flex-1 truncate text-left font-bold text-[max(10.5px,7cqw)] leading-tight"
              title={card.name}
            >
              {card.name}
            </p>
            <RarityMark
              rarity={rarity}
              onDark
              className="text-[max(11px,8cqw)]"
            />
          </div>
        )}
        {shiny && <div aria-hidden className="gloss" />}
        {children}
      </div>
    </div>
  );
}

/** まだ引いていないカードの場所。レア度だけがわかる */
export function EmptySlot({
  rarity,
  className,
}: {
  rarity: Rarity;
  className?: string;
}) {
  return (
    <div className={cn("@container w-full", className)}>
      <div className="grid aspect-5/7 w-full place-items-center rounded-[5cqw] bg-ink/6 ring-1 ring-ink/10 ring-inset">
        <span className="font-extrabold text-[max(12px,15cqw)] text-ink-3">
          {rarity}
        </span>
      </div>
    </div>
  );
}

export function CardBack({ className }: { className?: string }) {
  return (
    <div className={cn("@container size-full", className)}>
      <div className="relative grid size-full place-items-center rounded-[5cqw] bg-red">
        <span
          aria-hidden
          className="absolute inset-[4.5cqw] rounded-[2.5cqw] border-[0.8cqw] border-white/90"
        />
        <svg
          viewBox="0 0 100 100"
          aria-hidden="true"
          className="w-[46%]"
          fill="none"
          stroke="#fff"
          strokeWidth="3"
        >
          <circle cx="50" cy="50" r="46" />
          <path d="M4 50h92" />
          <path
            d="M20 34a34 34 0 0 1 15-15"
            strokeLinecap="round"
            strokeWidth="4"
          />
        </svg>
        <span className="absolute bottom-[11cqw] font-extrabold text-[6cqw] text-white tracking-tight">
          PhotoGacha
        </span>
      </div>
    </div>
  );
}

export function CountBadge({ count }: { count: number }) {
  if (count <= 1) return null;
  return (
    <span className="block rounded-[4px] bg-white px-1.5 py-1 font-bold text-[11px] text-ink leading-none tabular-nums">
      ×{count}
    </span>
  );
}

export function NewBadge() {
  return (
    <span className="block rounded-[4px] bg-red px-1.5 py-1 font-extrabold text-[10px] text-white leading-none">
      NEW
    </span>
  );
}
