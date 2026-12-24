"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { PointIcon } from "./icons";

/** ポイント表示。値が変わると差分がふわっと浮かぶ。 */
export function PointsPill({
  points,
  bonus = false,
  className,
}: {
  points: number | undefined;
  /** 今日のボーナスをまだ受け取っていない */
  bonus?: boolean;
  className?: string;
}) {
  const prev = useRef(points);
  const [deltas, setDeltas] = useState<{ id: number; value: number }[]>([]);
  const nextId = useRef(0);

  useEffect(() => {
    if (points === undefined) return;
    const before = prev.current;
    prev.current = points;
    if (before === undefined || before === points) return;
    const id = nextId.current++;
    setDeltas((d) => [...d, { id, value: points - before }]);
    const timer = setTimeout(
      () => setDeltas((d) => d.filter((x) => x.id !== id)),
      900,
    );
    return () => clearTimeout(timer);
  }, [points]);

  return (
    <div
      className={cn(
        "relative inline-flex h-11 items-center gap-1.5 rounded-xl px-2 font-bold transition-colors hover:bg-ink/6",
        className,
      )}
      aria-live="polite"
    >
      <span className="relative">
        <PointIcon className="size-5 text-ink-2" />
        {bonus && (
          <span
            aria-hidden
            className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-red ring-2 ring-card"
          />
        )}
      </span>
      <span className="text-lg tabular-nums">{points ?? "—"}</span>
      <span className="sr-only">ポイント</span>
      <span className="text-xs text-ink-2">pt</span>
      {deltas.map((d) => (
        <span
          key={d.id}
          aria-hidden
          className={cn(
            "pointer-events-none absolute -top-1 right-1 animate-float-up text-sm",
            d.value > 0 ? "text-rarity-r" : "text-red-deep",
          )}
        >
          {d.value > 0 ? `+${d.value}` : d.value}
        </span>
      ))}
    </div>
  );
}
