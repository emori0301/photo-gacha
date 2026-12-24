"use client";

import { ChevronLeft, ChevronRight, Download, X } from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { RarityTag } from "@/components/cards/rarity";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { RARITY_META, type Rarity } from "@/lib/constants/rarity";
import { cn, formatDate } from "@/lib/utils";

export type CollectedCard = {
  id: string;
  count: number;
  obtainedAt: Date;
  image: {
    id: string;
    name: string;
    description: string | null;
    imageUrl: string;
    rarity: Rarity;
    creatorName: string | null;
  };
};

async function download(url: string, name: string) {
  // Vercel Blob の画像は別のドメインにあるので読み込めない。保存用の URL（?download=1）を開く
  if (/^https:\/\//.test(url)) {
    const a = document.createElement("a");
    a.href = `${url}?download=1`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    return;
  }
  const res = await fetch(url);
  if (!res.ok) throw new Error("download failed");
  const blob = await res.blob();
  const ext = blob.type.split("/")[1]?.replace("jpeg", "jpg") || "jpg";
  const href = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = href;
  a.download = `${name.replace(/[\\/:*?"<>|]/g, "_")}.${ext}`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // クリック直後に解放すると一部ブラウザで失敗するので少し待つ
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}

/**
 * 引いたカードの写真を大きく見る画面。カードの形には切り抜かず、写真をまるごと見せる。
 * items の並び順で前後のカードへ移れる。
 */
export function CardDetailDialog({
  items,
  openId,
  onOpenIdChange,
}: {
  items: CollectedCard[];
  openId: string | null;
  onOpenIdChange: (id: string | null) => void;
}) {
  const [downloading, setDownloading] = useState(false);
  const index = items.findIndex((i) => i.id === openId);
  const item = items[index];
  const prev = items[index - 1];
  const next = items[index + 1];
  const swipeFrom = useRef<number | null>(null);

  const go = (to: CollectedCard | undefined) => to && onOpenIdChange(to.id);

  return (
    <Dialog open={!!item} onOpenChange={(o) => !o && onOpenIdChange(null)}>
      {item && (
        <DialogContent
          title={item.image.name}
          hideTitle
          showClose={false}
          className="max-w-4xl"
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") go(prev);
            if (e.key === "ArrowRight") go(next);
          }}
        >
          <div className="min-h-0 overflow-y-auto md:grid md:grid-cols-[1fr_300px]">
            <div
              className="relative grid h-[min(50dvh,520px)] touch-pan-y place-items-center bg-ink md:h-[min(80dvh,620px)]"
              onPointerDown={(e) => {
                swipeFrom.current =
                  e.pointerType === "touch" ? e.clientX : null;
              }}
              onPointerUp={(e) => {
                if (swipeFrom.current === null) return;
                const moved = e.clientX - swipeFrom.current;
                swipeFrom.current = null;
                if (moved > 48) go(prev);
                if (moved < -48) go(next);
              }}
            >
              <Image
                key={item.id}
                src={item.image.imageUrl}
                alt={item.image.name}
                fill
                sizes="(min-width: 768px) 600px, 100vw"
                className="animate-fade-in object-contain"
                draggable={false}
              />
              <NavButton side="left" to={prev} onGo={go} />
              <NavButton side="right" to={next} onGo={go} />
              <DialogClose asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="閉じる"
                  className="absolute top-2 right-2 bg-ink/60 text-white hover:bg-ink"
                >
                  <X className="size-5" />
                </Button>
              </DialogClose>
            </div>
            <div className="flex flex-col gap-4 p-5">
              <div>
                <p className="flex items-center gap-2 font-bold text-sm">
                  <RarityTag rarity={item.image.rarity} />
                  {RARITY_META[item.image.rarity].name}
                </p>
                <p className="mt-2 font-extrabold text-xl leading-snug [overflow-wrap:anywhere]">
                  {item.image.name}
                </p>
                {item.image.description && (
                  <p className="mt-2 whitespace-pre-wrap leading-relaxed [overflow-wrap:anywhere]">
                    {item.image.description}
                  </p>
                )}
              </div>
              <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-1.5 text-sm">
                <dt className="text-ink-2">撮った人</dt>
                <dd className="[overflow-wrap:anywhere]">
                  {item.image.creatorName ?? "不明"}
                </dd>
                <dt className="text-ink-2">はじめて引いた日</dt>
                <dd>{formatDate(item.obtainedAt)}</dd>
                <dt className="text-ink-2">持っている枚数</dt>
                <dd className="tabular-nums">{item.count}枚</dd>
              </dl>
              <Button
                variant="secondary"
                className="md:mt-auto"
                disabled={downloading}
                onClick={async () => {
                  setDownloading(true);
                  try {
                    await download(item.image.imageUrl, item.image.name);
                  } catch {
                    toast.error("保存できませんでした");
                  } finally {
                    setDownloading(false);
                  }
                }}
              >
                <Download />
                {downloading ? "準備中…" : "写真を保存"}
              </Button>
            </div>
          </div>
        </DialogContent>
      )}
    </Dialog>
  );
}

function NavButton({
  side,
  to,
  onGo,
}: {
  side: "left" | "right";
  to: CollectedCard | undefined;
  onGo: (to: CollectedCard) => void;
}) {
  if (!to) return null;
  const Icon = side === "left" ? ChevronLeft : ChevronRight;
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={side === "left" ? "前のカード" : "次のカード"}
      onClick={() => onGo(to)}
      className={cn(
        "absolute top-1/2 -translate-y-1/2 bg-ink/60 text-white hover:bg-ink",
        side === "left" ? "left-2" : "right-2",
      )}
    >
      <Icon className="size-5" />
    </Button>
  );
}
