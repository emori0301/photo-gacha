export const RARITY_LIST = ["N", "R", "SR", "SSR", "UR"] as const;

export type Rarity = (typeof RARITY_LIST)[number];

export type RarityRates = Record<Rarity, number>;

export const RARITY_META: Record<
  Rarity,
  { label: string; name: string; hint: string; order: number }
> = {
  N: { label: "N", name: "ノーマル", hint: "いつもの1枚", order: 1 },
  R: { label: "R", name: "レア", hint: "ちょっといい1枚", order: 2 },
  SR: {
    label: "SR",
    name: "スーパーレア",
    hint: "気に入っている1枚",
    order: 3,
  },
  SSR: {
    label: "SSR",
    name: "ダブルスーパーレア",
    hint: "人に見せたい1枚",
    order: 4,
  },
  UR: { label: "UR", name: "ウルトラレア", hint: "とっておきの1枚", order: 5 },
};

export const DEFAULT_RARITY_RATES: RarityRates = {
  N: 40,
  R: 30,
  SR: 20,
  SSR: 8,
  UR: 2,
};

/** パックを作るときに選ぶ「レアの出やすさ」。細かい数字は「自分で決める」で変えられる */
export const RATE_PRESETS: {
  id: string;
  label: string;
  hint: string;
  rates: RarityRates;
}[] = [
  {
    id: "normal",
    label: "ふつう",
    hint: "UR はめったに出ない",
    rates: DEFAULT_RARITY_RATES,
  },
  {
    id: "generous",
    label: "レア多め",
    hint: "SR 以上が半分くらい",
    rates: { N: 20, R: 28, SR: 27, SSR: 16, UR: 9 },
  },
  {
    id: "even",
    label: "どれも同じ",
    hint: "レア度で差をつけない",
    rates: { N: 20, R: 20, SR: 20, SSR: 20, UR: 20 },
  },
];

export const TOTAL_RARITY_RATE = 100;

export function isRarity(value: unknown): value is Rarity {
  return (
    typeof value === "string" &&
    (RARITY_LIST as readonly string[]).includes(value)
  );
}

export function compareRarity(a: Rarity, b: Rarity) {
  return RARITY_META[a].order - RARITY_META[b].order;
}
