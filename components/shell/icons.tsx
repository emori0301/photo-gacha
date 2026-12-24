import type * as React from "react";
import { cn } from "@/lib/utils";

/** メニューのアイコン。24×24・線 1.8 でそろえる */
function Icon({ className, children }: React.ComponentProps<"svg">) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn("size-6", className)}
    >
      {children}
    </svg>
  );
}

type IconProps = { className?: string };

/** ガチャの台 */
export function MachineIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="4.5" y="2.8" width="15" height="18.4" rx="2.6" />
      <path d="M4.5 12.6h15" />
      <circle cx="15" cy="16.9" r="1.7" />
      <path d="M8 16.9h2.6" />
    </Icon>
  );
}

/** カードを入れるアルバム */
export function AlbumIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3.6" y="3" width="7" height="8" rx="1.4" />
      <rect x="13.4" y="3" width="7" height="8" rx="1.4" />
      <rect x="3.6" y="13" width="7" height="8" rx="1.4" />
      <rect x="13.4" y="13" width="7" height="8" rx="1.4" />
    </Icon>
  );
}

/** 写真を足す */
export function AddPhotoIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M20.2 12.4V6.6A2.6 2.6 0 0 0 17.6 4H6.4a2.6 2.6 0 0 0-2.6 2.6v10.8A2.6 2.6 0 0 0 6.4 20h6" />
      <path d="m4 15.4 4.2-4 4.6 4.4" />
      <circle cx="15.2" cy="8.6" r="1.4" />
      <path d="M18.4 15.4v6M15.4 18.4h6" />
    </Icon>
  );
}

/** ポイント */
export function PointIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M10 16.4V7.8h2.8a2.7 2.7 0 0 1 0 5.4H10" />
    </Icon>
  );
}
