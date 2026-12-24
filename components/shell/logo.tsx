import { cn } from "@/lib/utils";

/**
 * ロゴの印。写真が 1 枚入ったカプセル。
 * 形を変えたら scripts/generate-icons.ts も合わせて `npm run icons` を実行する。
 */
export function CapsuleMark({
  className,
  top = "var(--color-red)",
  bottom = "#f4f5f6",
}: {
  className?: string;
  top?: string;
  bottom?: string;
}) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      className={cn("size-8", className)}
    >
      <circle cx="16" cy="16" r="14" fill={bottom} />
      <path d="M2 16a14 14 0 0 1 28 0Z" fill={top} />
      <path
        d="M2 16h28"
        stroke="#1a1c1e"
        strokeOpacity=".4"
        strokeWidth="1.2"
      />
      <circle
        cx="16"
        cy="16"
        r="13.5"
        fill="none"
        stroke="#1a1c1e"
        strokeOpacity=".32"
      />
      <path
        d="M7.6 11.2a10 10 0 0 1 4.6-4.4"
        stroke="#fff"
        strokeWidth="1.8"
        strokeLinecap="round"
        fill="none"
        opacity=".75"
      />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <CapsuleMark className="size-6" />
      <span className="font-extrabold text-[17px] tracking-tight">
        PhotoGacha
      </span>
    </span>
  );
}
