"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { CapsuleMark } from "@/components/shell/logo";
import type { Rarity } from "@/lib/constants/rarity";
import { cn } from "@/lib/utils";

export type PackSummary = {
  id: string;
  name: string;
  description: string | null;
  thumbnailUrl: string | null;
  cardCount: number;
  ownedCount: number;
  cards: { id: string; rarity: Rarity; owned: boolean }[];
  odds: Partial<Record<Rarity, number>>;
  isMine: boolean;
  creatorName: string | null;
};

export function packAuthor(pack: {
  isMine: boolean;
  creatorName: string | null;
}) {
  if (pack.isMine) return "自分のパック";
  return pack.creatorName ? `${pack.creatorName}さん` : "作者不明";
}

/** 台を選ぶ列。スマホでは台の上に横並び、PC では台の横に縦並びにする */
export function PackPicker({
  packs,
  selectedId,
  onSelect,
  disabled,
}: {
  packs: PackSummary[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  disabled?: boolean;
}) {
  const list = useRef<HTMLUListElement>(null);

  // 前回のパックやリンクで開いたパックが列の外にあるときは、見える位置まで送る
  useEffect(() => {
    if (!selectedId || !list.current) return;
    const el = list.current.querySelector<HTMLElement>('[data-active="true"]');
    if (!el) return;
    const { offsetLeft, offsetWidth } = el;
    const view = list.current;
    if (
      offsetLeft < view.scrollLeft ||
      offsetLeft + offsetWidth > view.scrollLeft + view.clientWidth
    ) {
      view.scrollTo({
        left: offsetLeft - (view.clientWidth - offsetWidth) / 2,
        behavior: "smooth",
      });
    }
  }, [selectedId]);

  return (
    <ul
      ref={list}
      aria-label="パック一覧"
      className="no-scrollbar relative -mx-4 flex gap-1 overflow-x-auto px-3 lg:mx-0 lg:grid lg:grid-cols-2 lg:gap-2 lg:overflow-visible lg:px-0"
    >
      {packs.map((pack) => {
        const active = pack.id === selectedId;
        const complete = pack.ownedCount >= pack.cardCount;
        return (
          <li
            key={pack.id}
            data-active={active}
            className="shrink-0 lg:min-w-0"
          >
            <button
              type="button"
              aria-pressed={active}
              disabled={disabled}
              onClick={() => onSelect(pack.id)}
              className={cn(
                "flex w-[76px] flex-col items-center gap-1 rounded-xl p-1 lg:w-full lg:flex-row lg:gap-3 lg:p-2.5 lg:text-left",
                "disabled:cursor-not-allowed",
                active
                  ? "lg:bg-card lg:ring-2 lg:ring-ink"
                  : "lg:bg-card/60 lg:hover:bg-card",
              )}
            >
              <span
                className={cn(
                  "relative block size-14 shrink-0 overflow-hidden rounded-xl bg-paper-2",
                  active &&
                    "ring-2 ring-ink ring-offset-2 ring-offset-paper lg:ring-0 lg:ring-offset-0",
                )}
              >
                {pack.thumbnailUrl ? (
                  <Image
                    src={pack.thumbnailUrl}
                    alt=""
                    fill
                    sizes="56px"
                    className="object-cover"
                  />
                ) : (
                  <CapsuleMark className="absolute inset-0 m-auto size-8" />
                )}
              </span>
              <span className="block w-full min-w-0">
                <span
                  className={cn(
                    "block truncate text-center text-[11px] lg:text-left lg:font-bold lg:text-[15px]",
                    active ? "font-bold text-ink" : "text-ink-2 lg:text-ink",
                  )}
                >
                  {pack.name}
                </span>
                <span className="hidden truncate text-ink-2 text-xs lg:block">
                  {packAuthor(pack)}
                  {" ・ "}
                  {complete
                    ? "コンプリート"
                    : `${pack.ownedCount}/${pack.cardCount}枚`}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
