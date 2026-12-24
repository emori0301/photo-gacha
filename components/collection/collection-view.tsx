"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useDeferredValue, useMemo, useState } from "react";
import {
  CountBadge,
  EmptySlot,
  PhotoCard,
} from "@/components/cards/photo-card";
import {
  EmptyState,
  PageTitle,
  Skeleton,
} from "@/components/common/empty-state";
import { type PackSummary, packAuthor } from "@/components/gacha/pack-picker";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { Segmented } from "@/components/ui/segmented";
import { RARITY_LIST, RARITY_META, type Rarity } from "@/lib/constants/rarity";
import { trpc } from "@/lib/trpc/client";
import { cn } from "@/lib/utils";
import { CardDetailDialog, type CollectedCard } from "./card-detail-dialog";

type SortKey = "new" | "rarity" | "count" | "name";
type View = "packs" | "all";

const SORTERS: Record<SortKey, (a: CollectedCard, b: CollectedCard) => number> =
  {
    new: (a, b) => +new Date(b.obtainedAt) - +new Date(a.obtainedAt),
    rarity: (a, b) =>
      RARITY_META[b.image.rarity].order - RARITY_META[a.image.rarity].order ||
      a.image.name.localeCompare(b.image.name, "ja"),
    count: (a, b) => b.count - a.count,
    name: (a, b) => a.image.name.localeCompare(b.image.name, "ja"),
  };

/** カードを入れるアルバムと同じ、スマホで横 3 枚の並び */
const GRID =
  "grid grid-cols-3 gap-2.5 sm:grid-cols-4 sm:gap-3 md:grid-cols-5 lg:grid-cols-6";

export function CollectionView() {
  const collection = trpc.collection.mine.useQuery();
  const stats = trpc.collection.stats.useQuery();
  const packs = trpc.pack.list.useQuery();
  const [view, setView] = useState<View>("packs");

  const items = collection.data ?? [];
  const s = stats.data;
  const loading = collection.isLoading || packs.isLoading;

  return (
    <>
      <PageTitle
        title="図鑑"
        lead={
          <>
            {s?.catalog ?? 0}種類のうち
            <b className="mx-0.5 text-ink tabular-nums">
              {s?.ownedInCatalog ?? 0}種類
            </b>
            。これまでに{s?.total ?? 0}枚引きました
          </>
        }
        action={
          items.length > 0 && (
            <Segmented
              label="図鑑の見かた"
              value={view}
              onChange={setView}
              options={[
                { value: "packs", label: "パックごと" },
                { value: "all", label: "カード一覧" },
              ]}
            />
          )
        }
      />

      {loading ? (
        <div className={GRID}>
          {Array.from({ length: 9 }, (_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: プレースホルダー
            <Skeleton key={i} className="aspect-5/7 rounded-md" />
          ))}
        </div>
      ) : collection.isError || packs.isError ? (
        <EmptyState
          title="図鑑を読み込めませんでした"
          action={
            <Button
              onClick={() => {
                void collection.refetch();
                void packs.refetch();
              }}
            >
              再読み込み
            </Button>
          }
        />
      ) : items.length === 0 ? (
        <EmptyState
          title="まだカードがありません"
          action={
            <Button asChild>
              <Link href="/">ガチャを回す</Link>
            </Button>
          }
        >
          引いたカードは、ここにパックごとに並びます。
        </EmptyState>
      ) : view === "packs" ? (
        <Album items={items} packs={packs.data ?? []} />
      ) : (
        <CardList items={items} />
      )}
    </>
  );
}

/** パックごとのページ。まだ引いていないカードは空きのまま見せて、あと何枚かがわかるようにする */
function Album({
  items,
  packs,
}: {
  items: CollectedCard[];
  packs: PackSummary[];
}) {
  const [open, setOpen] = useState<{ page: string; id: string } | null>(null);
  const byImage = new Map(items.map((i) => [i.image.id, i]));
  const inPack = new Set(packs.flatMap((p) => p.cards.map((c) => c.id)));
  // 作った人がパックから外したカードも、引いた人の手元には残る
  const loose = items.filter((i) => !inPack.has(i.image.id));
  // 1 枚でも持っているパックを先に、あと少しのものから並べる
  const pages = packs
    .map((pack) => ({
      pack,
      owned: pack.cards
        .map((c) => byImage.get(c.id))
        .filter((c): c is CollectedCard => c !== undefined),
    }))
    .sort(
      (a, b) =>
        Number(b.owned.length > 0) - Number(a.owned.length > 0) ||
        b.owned.length / b.pack.cardCount - a.owned.length / a.pack.cardCount,
    );

  return (
    <div className="space-y-4">
      {pages.map(({ pack, owned }) => {
        const complete = owned.length >= pack.cardCount;
        return (
          <section
            key={pack.id}
            aria-label={pack.name}
            className="rounded-2xl bg-card p-4 sm:p-5"
          >
            <div className="mb-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="truncate font-extrabold text-[17px]">
                  {pack.name}
                </h2>
                <p className="truncate text-ink-2 text-sm">
                  {packAuthor(pack)}
                  {" ・ "}
                  <span className="tabular-nums">
                    {owned.length}/{pack.cardCount}枚
                  </span>
                </p>
              </div>
              {complete ? (
                <span className="shrink-0 rounded-lg bg-ink px-2.5 py-1.5 font-bold text-white text-xs">
                  コンプリート
                </span>
              ) : (
                <Button asChild variant="secondary" size="sm">
                  <Link
                    href={`/?pack=${pack.id}`}
                    aria-label={`${pack.name}を引きに行く`}
                  >
                    引きに行く
                  </Link>
                </Button>
              )}
            </div>
            <ul className={GRID}>
              {pack.cards.map((card) => {
                const item = byImage.get(card.id);
                return (
                  <li key={card.id}>
                    {item ? (
                      <CardButton
                        item={item}
                        onOpen={() => setOpen({ page: pack.id, id: item.id })}
                      />
                    ) : (
                      <EmptySlot rarity={card.rarity} />
                    )}
                  </li>
                );
              })}
            </ul>
            <CardDetailDialog
              items={owned}
              openId={open?.page === pack.id ? open.id : null}
              onOpenIdChange={(id) =>
                setOpen(id ? { page: pack.id, id } : null)
              }
            />
          </section>
        );
      })}
      {loose.length > 0 && (
        <section
          aria-label="いまはパックにないカード"
          className="rounded-2xl bg-card p-4 sm:p-5"
        >
          <h2 className="mb-3 font-extrabold text-[17px]">
            いまはパックにないカード
          </h2>
          <ul className={GRID}>
            {loose.map((item) => (
              <li key={item.id}>
                <CardButton
                  item={item}
                  onOpen={() => setOpen({ page: "loose", id: item.id })}
                />
              </li>
            ))}
          </ul>
          <CardDetailDialog
            items={loose}
            openId={open?.page === "loose" ? open.id : null}
            onOpenIdChange={(id) => setOpen(id ? { page: "loose", id } : null)}
          />
        </section>
      )}
    </div>
  );
}

function CardList({ items }: { items: CollectedCard[] }) {
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [rarity, setRarity] = useState<Rarity | "ALL">("ALL");
  const [sort, setSort] = useState<SortKey>("new");
  const [openId, setOpenId] = useState<string | null>(null);

  const visible = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    return items
      .filter((item) => rarity === "ALL" || item.image.rarity === rarity)
      .filter(
        (item) =>
          !q ||
          item.image.name.toLowerCase().includes(q) ||
          item.image.description?.toLowerCase().includes(q) ||
          item.image.creatorName?.toLowerCase().includes(q),
      )
      .sort(SORTERS[sort]);
  }, [items, deferredQuery, rarity, sort]);

  const countOf = (r: Rarity) =>
    items.filter((i) => i.image.rarity === r).length;

  return (
    <>
      <div className="mb-4 flex flex-col gap-2.5 md:flex-row md:items-center">
        <div className="flex gap-2 md:flex-1">
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-3"
              aria-hidden
            />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="名前・撮った人"
              aria-label="カードを検索"
              className="pl-10"
            />
          </div>
          <Select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            aria-label="並び替え"
            className="w-32 shrink-0"
          >
            <option value="new">新しい順</option>
            <option value="rarity">レア度順</option>
            <option value="count">枚数順</option>
            <option value="name">名前順</option>
          </Select>
        </div>
        <fieldset className="flex gap-1.5">
          <legend className="sr-only">レア度で絞り込む</legend>
          {(["ALL", ...RARITY_LIST] as const).map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={rarity === r}
              disabled={r !== "ALL" && countOf(r) === 0}
              onClick={() => setRarity(r)}
              className={cn(
                "h-10 flex-1 rounded-lg px-2.5 font-bold text-sm transition-colors disabled:text-ink-3/60 md:flex-none md:px-3.5",
                rarity === r
                  ? "bg-ink text-white"
                  : "bg-card enabled:hover:bg-paper-2",
              )}
            >
              {r === "ALL" ? "全部" : r}
            </button>
          ))}
        </fieldset>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          title="条件に合うカードがありません"
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setQuery("");
                setRarity("ALL");
              }}
            >
              条件をリセット
            </Button>
          }
        />
      ) : (
        <ul className={GRID}>
          {visible.map((item) => (
            <li key={item.id}>
              <CardButton item={item} onOpen={() => setOpenId(item.id)} />
            </li>
          ))}
        </ul>
      )}

      <CardDetailDialog
        items={visible}
        openId={openId}
        onOpenIdChange={setOpenId}
      />
    </>
  );
}

function CardButton({
  item,
  onOpen,
}: {
  item: CollectedCard;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="block w-full rounded-md text-left"
      aria-label={`${item.image.name}（${RARITY_META[item.image.rarity].name}）の詳細`}
    >
      <PhotoCard
        card={item.image}
        sizes="(min-width: 1024px) 170px, 33vw"
        badge={<CountBadge count={item.count} />}
      />
    </button>
  );
}
