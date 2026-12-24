"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { PageTitle } from "@/components/common/empty-state";
import { Button } from "@/components/ui/button";
import { useDailyBonus } from "@/hooks/use-daily-bonus";
import {
  DAILY_BONUS,
  IMAGE_REWARD_DAILY_LIMIT,
  IMAGE_UPLOAD_REWARD,
  PACK_CREATE_REWARD,
  PACK_OPEN_COST,
  PACK_REWARD_DAILY_LIMIT,
  TAP_COOLDOWN_MS,
  TAP_REWARD,
  TAP_TARGET,
} from "@/lib/constants/points";
import { errorMessage, trpc } from "@/lib/trpc/client";
import { cn } from "@/lib/utils";

const BLADES = Array.from({ length: 6 }, (_, i) => i * 60);
const RING = 2 * Math.PI * 92;

function ShutterGame() {
  const utils = trpc.useUtils();
  const me = trpc.user.me.useQuery();
  const reward = trpc.user.tapReward.useMutation();
  // サーバーの最短間隔より早く送らないよう、前回受け取った時刻を覚えておく
  const lastRewardAt = useRef(0);
  const [developing, setDeveloping] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const left = me.data?.tapRewardsLeft;
  const exhausted = left === 0;
  const [count, setCount] = useState(0);
  const [snap, setSnap] = useState(0);
  const [flash, setFlash] = useState(0);
  const [earned, setEarned] = useState(0);
  const [pops, setPops] = useState<number[]>([]);
  const popId = useRef(0);

  const send = () => {
    reward.mutate(undefined, {
      onSuccess: (res) => {
        lastRewardAt.current = Date.now();
        setCount(0);
        setFlash((f) => f + 1);
        utils.user.me.setData(undefined, (old) =>
          old
            ? { ...old, points: res.points, tapRewardsLeft: res.tapRewardsLeft }
            : old,
        );
        setEarned((e) => e + res.reward);
        const id = popId.current++;
        setPops((p) => [...p, id]);
        setTimeout(() => setPops((p) => p.filter((x) => x !== id)), 900);
      },
      onError: (error) => {
        // 失敗したら 1 回分だけ戻し、もう 1 回押せば再挑戦できるようにする
        setCount(TAP_TARGET - 1);
        toast.error(errorMessage(error, "ポイントを受け取れませんでした"));
        void utils.user.me.invalidate();
      },
      onSettled: () => setDeveloping(false),
    });
  };

  const tap = () => {
    // 受け取り中・上限到達時はシャッターだけ切れる（回数は増やさない）
    setSnap((s) => s + 1);
    if (developing || exhausted) return;
    const next = count + 1;
    setCount(next);
    if (next < TAP_TARGET) return;
    setDeveloping(true);
    // 速すぎた場合は「現像中」として少し待ってから受け取る
    const wait = Math.max(
      0,
      lastRewardAt.current + TAP_COOLDOWN_MS + 150 - Date.now(),
    );
    timer.current = setTimeout(send, wait);
  };

  const progress = count / TAP_TARGET;

  return (
    <section className="relative overflow-hidden rounded-2xl bg-card p-5">
      {flash > 0 && (
        <div
          key={flash}
          aria-hidden="true"
          className="flash pointer-events-none absolute inset-0 z-10 bg-white"
        />
      )}
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-extrabold text-lg">シャッター連打</h2>
        {left !== undefined && (
          <p className="text-ink-2 text-sm tabular-nums">
            {exhausted ? "今日はここまで" : `今日はあと${left}回`}
          </p>
        )}
      </div>
      <p className="mt-0.5 text-ink-2 text-sm">
        {TAP_TARGET}回切るごとに +{TAP_REWARD}pt。連打でどうぞ。
      </p>

      <div className="relative mx-auto mt-5 grid size-56 place-items-center">
        <svg
          viewBox="0 0 200 200"
          className="absolute inset-0 -rotate-90"
          aria-hidden="true"
        >
          <circle
            cx="100"
            cy="100"
            r="92"
            fill="none"
            stroke="var(--color-paper-2)"
            strokeWidth="8"
          />
          <circle
            cx="100"
            cy="100"
            r="92"
            fill="none"
            stroke="var(--color-red)"
            strokeWidth="8"
            strokeDasharray={RING}
            strokeDashoffset={RING * (1 - progress)}
            className="transition-[stroke-dashoffset] duration-150"
          />
        </svg>
        <button
          type="button"
          onClick={tap}
          aria-label={`シャッターを切る（${count} / ${TAP_TARGET}）`}
          className="relative size-44 touch-manipulation overflow-hidden rounded-full bg-ink transition-transform active:scale-95"
        >
          <svg
            key={snap}
            viewBox="-50 -50 100 100"
            className={cn(
              "absolute inset-0 size-full",
              snap > 0 && "aperture-snap",
            )}
            aria-hidden="true"
          >
            {BLADES.map((deg) => (
              <path
                key={deg}
                d="M0 -46 L40 -23 L8 -6 Z"
                transform={`rotate(${deg})`}
                fill={deg % 120 === 0 ? "#34393e" : "#272b2f"}
                stroke="#4b5157"
                strokeWidth="1"
              />
            ))}
            <circle r="13" fill="#121416" stroke="#646a70" strokeWidth="1.5" />
            <circle cx="-4" cy="-5" r="4" fill="#fff" opacity=".35" />
          </svg>
          <span className="absolute inset-x-0 bottom-7 font-bold text-lg text-white tabular-nums">
            {developing ? "現像中…" : `${count}/${TAP_TARGET}`}
          </span>
        </button>
        {pops.map((id) => (
          <span
            key={id}
            aria-hidden="true"
            className="pointer-events-none absolute top-6 animate-float-up font-extrabold text-2xl text-red"
          >
            +{TAP_REWARD}pt
          </span>
        ))}
      </div>
      <p className="mt-4 text-center text-ink-2 text-sm" aria-live="polite">
        今回 <b className="text-ink tabular-nums">+{earned}pt</b>
        {exhausted && " ・ つづきはまた明日"}
      </p>
    </section>
  );
}

function DailyBonus() {
  const bonus = useDailyBonus();
  return (
    <section className="flex items-center justify-between gap-4 rounded-2xl bg-card p-5">
      <div>
        <h2 className="font-extrabold text-lg">今日のボーナス</h2>
        <p className="mt-0.5 text-ink-2 text-sm">
          1日1回 +{DAILY_BONUS}pt。夜0時に復活
        </p>
      </div>
      <Button
        variant={bonus.available ? "primary" : "secondary"}
        disabled={!bonus.available || bonus.pending || bonus.loading}
        onClick={bonus.claim}
      >
        {bonus.loading
          ? "確認中…"
          : bonus.available
            ? "受け取る"
            : "受け取り済み"}
      </Button>
    </section>
  );
}

function MakeRow({
  href,
  label,
  note,
  points,
}: {
  href: string;
  label: string;
  note: string;
  points: number;
}) {
  return (
    <li>
      <Link
        href={href}
        className="flex items-center gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-paper"
      >
        <span className="min-w-0 flex-1">
          <span className="block font-bold">{label}</span>
          <span className="block text-ink-2 text-sm">{note}</span>
        </span>
        <span className="font-bold tabular-nums">+{points}pt</span>
        <ChevronRight className="size-4 text-ink-3" aria-hidden />
      </Link>
    </li>
  );
}

export function EarnView() {
  const me = trpc.user.me.useQuery();
  const pulls = Math.floor((me.data?.points ?? 0) / PACK_OPEN_COST);
  return (
    <>
      <PageTitle
        title="ポイント"
        lead={
          me.data
            ? pulls > 0
              ? `いま${me.data.points}pt。ガチャを${pulls}回まわせます。`
              : `いま${me.data.points}pt。あと${PACK_OPEN_COST - me.data.points}ptで1回まわせます。`
            : `ガチャは1回${PACK_OPEN_COST}ptです。`
        }
      />
      <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-2">
        <DailyBonus />
        <div className="lg:row-span-2">
          <ShutterGame />
        </div>
        <section className="rounded-2xl bg-card p-5 pb-4">
          <h2 className="mb-1 font-extrabold text-lg">つくってためる</h2>
          <ul className="-mx-2 divide-y divide-line">
            <MakeRow
              href="/studio"
              label="写真をカードにする"
              note={`1日${IMAGE_REWARD_DAILY_LIMIT}枚分まで`}
              points={IMAGE_UPLOAD_REWARD}
            />
            <MakeRow
              href="/studio?tab=packs"
              label="パックを作る"
              note={`1日${PACK_REWARD_DAILY_LIMIT}回まで`}
              points={PACK_CREATE_REWARD}
            />
          </ul>
          <p className="mt-2 text-ink-2 text-xs">
            カードやパックを削除すると、作ったときのポイントは戻します。
          </p>
        </section>
      </div>
    </>
  );
}
