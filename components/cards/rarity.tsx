import { RARITY_META, type Rarity } from "@/lib/constants/rarity";
import { cn } from "@/lib/utils";

export const RARITY_TEXT: Record<Rarity, string> = {
  N: "text-rarity-n",
  R: "text-rarity-r",
  SR: "text-rarity-sr",
  SSR: "text-rarity-ssr",
  UR: "text-rarity-ur",
};

/** レア度の見本。カードの紙（白・銀・金・黒のホロ）と同じ見え方にする */
const CHIP: Record<Rarity, string> = {
  N: "bg-white text-rarity-n ring-1 ring-ink/20 ring-inset",
  R: "bg-rarity-r text-white",
  SR: "bg-[linear-gradient(128deg,#dfe5e9,#b4bfc7_30%,#f4f7f8_52%,#b9c4cb)] text-[#17417f]",
  SSR: "bg-[linear-gradient(128deg,#ecd28a,#d0a340_30%,#fbeebd_52%,#cf9f3c)] text-[#523800]",
  UR: "bg-[#15171a] text-white",
};

/** 文字だけのレア度。UR はホログラムの箔押しにする */
export function RarityMark({
  rarity,
  onDark = false,
  className,
}: {
  rarity: Rarity;
  /** UR の黒いカードの上など、暗い地に置くとき */
  onDark?: boolean;
  className?: string;
}) {
  return (
    <span
      title={RARITY_META[rarity].name}
      className={cn(
        "font-extrabold leading-none",
        onDark && rarity === "UR"
          ? "holo bg-clip-text text-transparent"
          : RARITY_TEXT[rarity],
        className,
      )}
    >
      {RARITY_META[rarity].label}
    </span>
  );
}

export function RarityTag({
  rarity,
  className,
}: {
  rarity: Rarity;
  className?: string;
}) {
  return (
    <span
      title={RARITY_META[rarity].name}
      className={cn(
        "inline-flex h-5 min-w-8 items-center justify-center rounded-[5px] px-1 font-extrabold text-[11px] leading-none",
        CHIP[rarity],
        className,
      )}
    >
      {rarity === "UR" ? (
        <span className="holo bg-clip-text text-transparent">
          {RARITY_META[rarity].label}
        </span>
      ) : (
        RARITY_META[rarity].label
      )}
    </span>
  );
}
