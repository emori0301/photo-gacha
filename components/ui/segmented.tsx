"use client";

import type * as React from "react";
import { useRef } from "react";
import { cn } from "@/lib/utils";

/** ラジオボタン相当の選択 UI（矢印キーで移動できる） */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
  size = "md",
}: {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: React.ReactNode; className?: string }[];
  label: string;
  className?: string;
  size?: "sm" | "md";
}) {
  const group = useRef<HTMLDivElement>(null);
  const move = (dir: 1 | -1) => {
    const i = options.findIndex((o) => o.value === value);
    const nextIndex = (i + dir + options.length) % options.length;
    onChange(options[nextIndex].value);
    // 選択と一緒にフォーカスも移す（roving tabindex）
    group.current
      ?.querySelectorAll<HTMLButtonElement>('[role="radio"]')
      [nextIndex]?.focus();
  };
  return (
    <div
      ref={group}
      role="radiogroup"
      aria-label={label}
      className={cn("inline-flex rounded-xl bg-ink/8 p-1", className)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowDown") {
          e.preventDefault();
          move(1);
        } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
          e.preventDefault();
          move(-1);
        }
      }}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          // biome-ignore lint/a11y/useSemanticElements: 見た目を自由にするため button に radio ロールを付けている
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(o.value)}
            className={cn(
              "rounded-lg font-bold transition-colors",
              size === "sm" ? "h-8 px-2.5 text-xs" : "h-9 px-4 text-sm",
              active
                ? "bg-card text-ink shadow-[0_1px_2px_rgb(26_28_30/0.2)]"
                : "text-ink-2 hover:text-ink",
              active && o.className,
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
