"use client";

import { Segmented } from "@/components/ui/segmented";
import { RARITY_LIST, RARITY_META, type Rarity } from "@/lib/constants/rarity";

export function RarityPicker({
  value,
  onChange,
}: {
  value: Rarity;
  onChange: (r: Rarity) => void;
}) {
  return (
    <div>
      <Segmented
        label="レア度"
        value={value}
        onChange={onChange}
        className="flex w-full [&>button]:flex-1 [&>button]:px-0"
        options={RARITY_LIST.map((r) => ({
          value: r,
          label: r,
          className: "bg-ink text-white",
        }))}
      />
      <p className="mt-1 text-ink-2 text-xs">
        {RARITY_META[value].name}：{RARITY_META[value].hint}
      </p>
    </div>
  );
}
