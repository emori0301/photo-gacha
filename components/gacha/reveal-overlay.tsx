"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  CardBack,
  CountBadge,
  NewBadge,
  PhotoCard,
} from "@/components/cards/photo-card";
import { Button } from "@/components/ui/button";
import { RARITY_META, type Rarity } from "@/lib/constants/rarity";
import { cn } from "@/lib/utils";

export type RevealCard = {
  id: string;
  name: string;
  description: string | null;
  imageUrl: string;
  rarity: Rarity;
  creatorName: string | null;
  /** 「◯◯さんの写真」の代わりに出す文（見本のガチャ用） */
  credit?: string;
  isNew: boolean;
  owned: number;
};

/** 2 枚目からは、裏面を一瞬見せてから自分でめくれる（1 枚につき 1 タップで進める） */
const AUTO_FLIP_MS = 420;

/** 当たりのときに変える背景と集中線の色。N・R は変えない */
const STAGE: Partial<Record<Rarity, { bg: string; line: string }>> = {
  SR: { bg: "#17263f", line: "#8fb4ee" },
  SSR: { bg: "#38290a", line: "#f0cb6c" },
  UR: { bg: "#0b0c0e", line: "#ffffff" },
};

export function RevealOverlay({
  open,
  packName,
  cards,
  onClose,
  actions,
}: {
  open: boolean;
  packName: string;
  cards: RevealCard[];
  onClose: () => void;
  /** 結果の下に置くボタン */
  actions: React.ReactNode;
}) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [summary, setSummary] = useState(false);
  const mainButton = useRef<HTMLButtonElement>(null);

  // 新しい結果が来たら最初から
  useEffect(() => {
    if (!open) return;
    setIndex(0);
    setFlipped(false);
    setSummary(false);
    // めくったときに写真が遅れて出ないよう、先に読み込んでおく
    for (const card of cards) {
      const image = new window.Image();
      image.src = card.imageUrl;
    }
  }, [open, cards]);

  useEffect(() => {
    if (!open || index === 0) return;
    const timer = setTimeout(() => setFlipped(true), AUTO_FLIP_MS);
    return () => clearTimeout(timer);
  }, [open, index]);

  const current = cards[index];
  const isLast = index === cards.length - 1;
  const stage = !summary && flipped && current && STAGE[current.rarity];

  const advance = useCallback(() => {
    if (summary) return;
    if (!flipped) {
      setFlipped(true);
    } else if (isLast) {
      setSummary(true);
    } else {
      setFlipped(false);
      setIndex((i) => i + 1);
    }
  }, [summary, flipped, isLast]);

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-ink data-[state=open]:animate-fade-in" />
        <DialogPrimitive.Content
          className="fixed inset-0 z-50 flex flex-col overflow-hidden pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] text-white outline-none transition-colors duration-500"
          style={{ backgroundColor: stage ? stage.bg : undefined }}
          // 開いたら「めくる」ボタンにフォーカスし、スペース/Enter でめくれるようにする
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            mainButton.current?.focus();
          }}
          onKeyDown={(e) => {
            if (summary) return;
            const onButton = (e.target as HTMLElement).tagName === "BUTTON";
            // ボタン上のスペース/Enter はボタン自身の動作に任せる
            if (
              e.key === "ArrowRight" ||
              (!onButton && (e.key === " " || e.key === "Enter"))
            ) {
              e.preventDefault();
              advance();
            }
          }}
        >
          <div className="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-2.5">
            <DialogPrimitive.Title className="min-w-0 flex-1 truncate font-bold text-[15px]">
              {packName}
            </DialogPrimitive.Title>
            <DialogPrimitive.Description className="sr-only">
              カードを 1 枚ずつめくって結果を確認します
            </DialogPrimitive.Description>
            {!summary && (
              <Button
                variant="ghost"
                size="sm"
                className="text-white/80 hover:bg-white/10"
                onClick={() => setSummary(true)}
              >
                まとめて見る
              </Button>
            )}
            <DialogPrimitive.Close asChild>
              <Button
                variant="ghost"
                size="icon"
                className="-mr-2 text-white hover:bg-white/10"
                aria-label="閉じる"
              >
                <X className="size-5" />
              </Button>
            </DialogPrimitive.Close>
          </div>

          {!summary && current ? (
            <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-5 px-4 pb-6">
              <div className="relative w-[min(74vw,330px,calc((100dvh-250px)*0.714))]">
                {stage && (
                  <div
                    aria-hidden
                    key={`lines-${index}`}
                    className="focus-lines pointer-events-none absolute top-1/2 left-1/2 size-[300vmax]"
                    style={{
                      background: `repeating-conic-gradient(${stage.line} 0deg 0.5deg, transparent 0.5deg 4deg, ${stage.line} 4deg 4.9deg, transparent 4.9deg 7deg)`,
                      maskImage:
                        "radial-gradient(circle, transparent 0 14vmax, #000 60vmax)",
                    }}
                  />
                )}

                <button
                  type="button"
                  key={index}
                  onClick={advance}
                  aria-label={flipped ? "次へ" : "カードをめくる"}
                  className="flip-scene relative block w-full animate-rise text-ink"
                >
                  <div className="flip-inner relative" data-flipped={flipped}>
                    <div className="flip-face flip-front">
                      <PhotoCard
                        card={current}
                        strong
                        tilt={flipped}
                        priority
                        sizes="330px"
                      >
                        {flipped && stage && (
                          <span
                            aria-hidden
                            className="sweep pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-white/50 blur-md"
                          />
                        )}
                      </PhotoCard>
                    </div>
                    <div className="flip-face absolute inset-0">
                      <CardBack />
                    </div>
                  </div>
                </button>
              </div>

              <div className="relative h-13 text-center" aria-live="polite">
                {flipped && (
                  <div className="animate-rise">
                    <p
                      className={cn(
                        "font-extrabold text-xl leading-tight",
                        current.rarity === "UR" &&
                          "holo bg-clip-text text-transparent",
                      )}
                      style={{
                        color:
                          current.rarity === "UR"
                            ? undefined
                            : STAGE[current.rarity]?.line,
                      }}
                    >
                      {RARITY_META[current.rarity].name}
                    </p>
                    <p className="mt-1 text-sm text-white/75">
                      {current.credit ??
                        (current.creatorName
                          ? `${current.creatorName}さんの写真`
                          : "作者不明")}
                      {" ・ "}
                      {current.isNew
                        ? "はじめて引いた"
                        : `${current.owned}枚目`}
                    </p>
                  </div>
                )}
              </div>

              <Button
                ref={mainButton}
                variant="light"
                size="lg"
                onClick={advance}
                className="relative min-w-60"
              >
                {index === 0 && !flipped
                  ? "めくる"
                  : isLast
                    ? "結果を見る"
                    : "つぎのカード"}
              </Button>
              <p className="relative -mt-2 text-sm text-white/70 tabular-nums">
                {index + 1} / {cards.length}
              </p>
            </div>
          ) : (
            <div className="min-h-0 flex-1 overflow-y-auto px-4 pt-2 pb-8">
              <div className="mx-auto flex min-h-full max-w-4xl flex-col justify-center">
                <h2 className="mb-5 text-center font-extrabold text-xl">
                  今回の結果
                </h2>
                <ul className="flex flex-wrap justify-center gap-x-3 gap-y-4 text-ink">
                  {cards.map((card, i) => (
                    <li
                      // biome-ignore lint/suspicious/noArrayIndexKey: 同じカードが複数出るため位置で識別する
                      key={i}
                      className="w-[calc((100%-1.5rem)/3)] max-w-[160px] animate-rise"
                      style={{
                        animationDelay: `${i * 60}ms`,
                        animationFillMode: "backwards",
                      }}
                    >
                      <PhotoCard
                        card={card}
                        sizes="160px"
                        badge={
                          card.isNew ? (
                            <NewBadge />
                          ) : (
                            <CountBadge count={card.owned} />
                          )
                        }
                      />
                    </li>
                  ))}
                </ul>
                <div className="mt-8">{actions}</div>
              </div>
            </div>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
