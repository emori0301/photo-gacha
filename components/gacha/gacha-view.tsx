"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { EmptyState, Skeleton } from "@/components/common/empty-state";
import { ShareButton } from "@/components/common/share-button";
import { Button } from "@/components/ui/button";
import { useDailyBonus } from "@/hooks/use-daily-bonus";
import { DAILY_BONUS, PACK_OPEN_COST } from "@/lib/constants/points";
import type { Rarity } from "@/lib/constants/rarity";
import { errorMessage, trpc } from "@/lib/trpc/client";
import { GachaMachine, type MachinePhase } from "./gacha-machine";
import { PackLineup } from "./pack-lineup";
import { PackPicker, packAuthor } from "./pack-picker";
import { type RevealCard, RevealOverlay } from "./reveal-overlay";

const LAST_PACK_KEY = "photogacha:last-pack";
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function readLastPack() {
  try {
    return localStorage.getItem(LAST_PACK_KEY);
  } catch {
    return null;
  }
}

function saveLastPack(id: string) {
  try {
    localStorage.setItem(LAST_PACK_KEY, id);
  } catch {
    // 保存できなくても動作には影響しない
  }
}

export function GachaView() {
  const utils = trpc.useUtils();
  const packs = trpc.pack.list.useQuery();
  const me = trpc.user.me.useQuery();
  const open = trpc.pack.open.useMutation();
  const bonus = useDailyBonus();
  // 友だちに送ったリンク（/?pack=...）から開いたときは、そのパックを選んでおく
  const linkedId = useSearchParams().get("pack");

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [phase, setPhase] = useState<MachinePhase>("idle");
  const [result, setResult] = useState<{
    id: number;
    cards: RevealCard[];
    best: Rarity;
    points: number;
  } | null>(null);
  const [revealOpen, setRevealOpen] = useState(false);
  const busy = useRef(false);

  const list = packs.data ?? [];
  const selected = list.find((p) => p.id === selectedId) ?? null;
  const points = me.data?.points ?? 0;

  // 初期選択: リンクのパック → 前回のパック → 先頭
  useEffect(() => {
    if (!packs.data?.length) return;
    if (selectedId && packs.data.some((p) => p.id === selectedId)) return;
    const find = (id: string | null) => packs.data.find((p) => p.id === id)?.id;
    setSelectedId(find(linkedId) ?? find(readLastPack()) ?? packs.data[0].id);
  }, [packs.data, selectedId, linkedId]);

  const select = (id: string) => {
    setSelectedId(id);
    saveLastPack(id);
  };

  const turn = async () => {
    if (!selected || busy.current) return;
    // 「もう一回」から呼ばれたときも最新の残高で判定する
    const current = utils.user.me.getData()?.points ?? 0;
    if (current < PACK_OPEN_COST) {
      toast.error(`ポイントが足りません（${PACK_OPEN_COST}pt 必要）`);
      return;
    }
    busy.current = true;
    setPhase("turning");
    try {
      const [res] = await Promise.all([
        open.mutateAsync({ packId: selected.id }),
        wait(900),
      ]);
      // 途中で画面を離れても図鑑などが最新になるよう、結果が出た時点で更新する
      void utils.collection.invalidate();
      void utils.pack.list.invalidate();
      void utils.image.mine.invalidate();
      utils.user.me.setData(undefined, (old) =>
        old ? { ...old, points: res.points } : old,
      );
      // id を変えてリビール画面の状態（何枚目か等）を毎回リセットする
      setResult((prev) => ({ ...res, id: (prev?.id ?? 0) + 1 }));
      setPhase("capsule");
    } catch (error) {
      toast.error(errorMessage(error, "ガチャを回せませんでした"));
      setPhase("idle");
      void utils.user.me.invalidate();
      void utils.pack.list.invalidate();
    } finally {
      busy.current = false;
    }
  };

  const openCapsule = async () => {
    if (phase !== "capsule") return;
    setPhase("opening");
    toast.dismiss();
    await wait(420);
    setRevealOpen(true);
  };

  const finish = () => {
    setRevealOpen(false);
    setPhase("idle");
  };

  // 結果を見る前に別の画面へ移動した場合も、引いたカードは図鑑に入っていることを伝える
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  useEffect(
    () => () => {
      if (phaseRef.current === "capsule" || phaseRef.current === "opening") {
        toast("引いたカードは図鑑に追加されています");
      }
    },
    [],
  );

  const again = () => {
    finish();
    // ダイアログが閉じてから回し始める
    setTimeout(() => void turn(), 150);
  };

  const canAfford = points >= PACK_OPEN_COST;
  const short = phase === "idle" && me.isSuccess && !canAfford;

  return (
    <>
      <h1 className="sr-only">ガチャ</h1>

      {packs.isLoading ? (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[360px_1fr] lg:gap-12">
          <Skeleton className="mx-auto h-[480px] w-full max-w-[360px] rounded-[22px]" />
          <Skeleton className="hidden h-60 lg:block" />
        </div>
      ) : packs.isError ? (
        <EmptyState
          title="パックを読み込めませんでした"
          action={<Button onClick={() => packs.refetch()}>再読み込み</Button>}
        />
      ) : list.length === 0 ? (
        <EmptyState
          title="まだパックがありません"
          action={
            <Button asChild>
              <Link href="/studio">写真を選んでパックを作る</Link>
            </Button>
          }
        >
          写真をカードにしてパックにまとめると、ここで引けるようになります。
        </EmptyState>
      ) : (
        <div className="grid grid-cols-1 items-start gap-x-12 gap-y-6 lg:grid-cols-[360px_1fr] lg:grid-rows-[auto_1fr]">
          <div className="lg:col-start-2 lg:row-start-1">
            <h2 className="mb-3 hidden font-extrabold text-lg lg:block">
              パックをえらぶ
            </h2>
            <PackPicker
              packs={list}
              selectedId={selectedId}
              onSelect={select}
              disabled={phase !== "idle"}
            />
          </div>

          <div className="-mt-4 lg:sticky lg:top-24 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:mt-0">
            {selected ? (
              <GachaMachine
                pack={selected}
                caption={`${packAuthor(selected)} ・ 全${selected.cardCount}枚`}
                phase={phase}
                best={result?.best ?? null}
                canTurn={phase === "idle" && canAfford}
                onTurn={turn}
                onOpenCapsule={openCapsule}
              />
            ) : (
              <Skeleton className="mx-auto h-[420px] w-full max-w-[320px] rounded-[22px] lg:max-w-[360px]" />
            )}
            {/* 画面がとても低いスマホでも、次に押すボタンは下のメニューのすぐ上に残す */}
            <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 mx-auto mt-3 flex w-full max-w-[320px] flex-col rounded-2xl ring-4 ring-paper md:static lg:max-w-[360px]">
              {phase === "capsule" || phase === "opening" ? (
                <Button
                  size="lg"
                  onClick={openCapsule}
                  disabled={phase === "opening"}
                >
                  カプセルを開ける
                </Button>
              ) : short ? (
                // 足りないときは、いちばん早くためられる方法をそのまま押せるようにする
                bonus.available ? (
                  <Button
                    size="lg"
                    onClick={bonus.claim}
                    disabled={bonus.pending}
                  >
                    今日のボーナス +{DAILY_BONUS}pt を受け取る
                  </Button>
                ) : (
                  <Button asChild size="lg">
                    <Link href="/earn">ポイントをためる</Link>
                  </Button>
                )
              ) : (
                <Button
                  size="lg"
                  onClick={turn}
                  disabled={!selected || phase !== "idle" || !canAfford}
                >
                  {phase === "turning"
                    ? "ガラガラ…"
                    : `${PACK_OPEN_COST}pt で回す`}
                </Button>
              )}
            </div>
            <div className="mx-auto mt-3 flex w-full max-w-[320px] flex-col gap-1.5 empty:hidden lg:max-w-[360px]">
              {short && phase === "idle" && (
                <p className="text-center text-ink-2 text-sm">
                  あと {PACK_OPEN_COST - points}pt で回せます
                </p>
              )}
              {bonus.available && !short && phase === "idle" && (
                <div className="flex items-center justify-between gap-3 rounded-xl bg-card py-1 pr-1 pl-3.5">
                  <p className="font-bold text-sm">今日のボーナス</p>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={bonus.pending}
                    onClick={bonus.claim}
                  >
                    +{DAILY_BONUS}pt 受け取る
                  </Button>
                </div>
              )}
              {selected?.isMine && phase === "idle" && (
                <ShareButton pack={selected} variant="ghost" />
              )}
            </div>
          </div>

          {selected && (
            <div className="rounded-2xl bg-card p-4 sm:p-5 lg:col-start-2 lg:row-start-2">
              <PackLineup key={selected.id} pack={selected} />
            </div>
          )}
        </div>
      )}

      {result && (
        <RevealOverlay
          key={result.id}
          open={revealOpen}
          packName={selected?.name ?? "ガチャ結果"}
          cards={result.cards}
          onClose={finish}
          actions={
            <>
              <div className="flex flex-wrap justify-center gap-2">
                <Button
                  size="lg"
                  onClick={again}
                  disabled={(me.data?.points ?? result.points) < PACK_OPEN_COST}
                >
                  もう一回（{PACK_OPEN_COST}pt）
                </Button>
                <Button asChild variant="light" size="lg">
                  <Link href="/collection" onClick={finish}>
                    図鑑を見る
                  </Link>
                </Button>
              </div>
              <p className="mt-3 text-center text-sm text-white/70">
                のこり {me.data?.points ?? result.points}pt
                {(me.data?.points ?? result.points) < PACK_OPEN_COST && (
                  <>
                    {" ・ "}
                    <Link
                      href="/earn"
                      onClick={finish}
                      className="text-white underline underline-offset-4"
                    >
                      ポイントをためる
                    </Link>
                  </>
                )}
              </p>
            </>
          }
        />
      )}
    </>
  );
}
