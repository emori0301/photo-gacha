"use client";

import { useState } from "react";
import { EmptySlot, PhotoCard } from "@/components/cards/photo-card";
import { RarityTag } from "@/components/cards/rarity";
import {
  CardDetailDialog,
  type CollectedCard,
} from "@/components/collection/card-detail-dialog";
import { Button } from "@/components/ui/button";
import { RARITY_LIST } from "@/lib/constants/rarity";
import { trpc } from "@/lib/trpc/client";
import { formatPercent } from "@/lib/utils";
import type { PackSummary } from "./pack-picker";

/** 最初に見せる枚数（スマホで 3 段分） */
const FIRST = 15;

/** 選んだパックのなかみ。引いたカードは写真で、まだのカードはレア度だけの空きで見せる */
export function PackLineup({ pack }: { pack: PackSummary }) {
  const collection = trpc.collection.mine.useQuery();
  const [openId, setOpenId] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);

  const mine = new Map(
    (collection.data ?? []).map((item) => [item.image.id, item]),
  );
  const owned = pack.cards
    .map((c) => mine.get(c.id))
    .filter((c): c is CollectedCard => c !== undefined);
  const cards = showAll ? pack.cards : pack.cards.slice(0, FIRST);
  const rest = pack.cards.length - cards.length;
  const rates = [...RARITY_LIST].reverse().filter((r) => pack.odds[r]);

  return (
    <section aria-labelledby="lineup-title">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 id="lineup-title" className="font-extrabold text-lg">
          なかみ
        </h2>
        <p className="text-ink-2 text-sm tabular-nums">
          {pack.cardCount}枚のうち
          <b className="mx-0.5 text-ink">{pack.ownedCount}枚</b>
          あつめた
        </p>
      </div>

      {pack.description && (
        <p className="-mt-1 mb-3 text-ink-2 text-sm">{pack.description}</p>
      )}

      <ul className="grid grid-cols-5 gap-2 sm:grid-cols-6 lg:grid-cols-7">
        {cards.map((card) => {
          const item = mine.get(card.id);
          return (
            <li key={card.id}>
              {item ? (
                <button
                  type="button"
                  onClick={() => setOpenId(item.id)}
                  aria-label={`${item.image.name}を見る`}
                  className="block w-full rounded-md"
                >
                  <PhotoCard
                    card={item.image}
                    compact
                    tilt={false}
                    sizes="90px"
                  />
                </button>
              ) : (
                <EmptySlot rarity={card.rarity} />
              )}
            </li>
          );
        })}
      </ul>
      {rest > 0 && (
        <Button
          variant="ghost"
          size="sm"
          className="mt-2 w-full"
          onClick={() => setShowAll(true)}
        >
          のこり{rest}枚も見る
        </Button>
      )}

      <dl
        aria-label="レア度ごとの出る確率"
        className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm"
      >
        {rates.map((r) => (
          <div key={r} className="flex items-center gap-1.5">
            <dt>
              <RarityTag rarity={r} />
            </dt>
            <dd className="text-ink-2 tabular-nums">
              {formatPercent(pack.odds[r] ?? 0)}
            </dd>
          </div>
        ))}
      </dl>

      <CardDetailDialog
        items={owned}
        openId={openId}
        onOpenIdChange={setOpenId}
      />
    </section>
  );
}
