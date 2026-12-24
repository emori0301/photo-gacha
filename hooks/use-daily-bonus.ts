"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import { errorMessage, trpc } from "@/lib/trpc/client";

/** 今日のボーナスの状態と受け取り。ガチャ画面とポイント画面で使う */
export function useDailyBonus() {
  const utils = trpc.useUtils();
  const me = trpc.user.me.useQuery(undefined, { refetchOnWindowFocus: true });
  const nextAt = me.data?.nextDailyBonusAt;
  // 画面を開いたまま日付が変わったら、ボーナスと上限を取り直す
  useEffect(() => {
    if (!nextAt) return;
    const ms = new Date(nextAt).getTime() - Date.now() + 1000;
    if (ms > 24 * 60 * 60 * 1000) return;
    const t = setTimeout(() => void me.refetch(), Math.max(0, ms));
    return () => clearTimeout(t);
  }, [nextAt, me.refetch]);
  const claim = trpc.user.claimDailyBonus.useMutation({
    onSuccess: (res) => {
      utils.user.me.setData(undefined, (old) =>
        old ? { ...old, points: res.points, dailyBonusAvailable: false } : old,
      );
      void utils.user.me.invalidate();
      toast.success(`今日のボーナス +${res.reward}pt`);
    },
    onError: (error) => {
      toast.error(errorMessage(error, "受け取れませんでした"));
      void utils.user.me.invalidate();
    },
  });
  return {
    loading: me.isLoading,
    available: me.data?.dailyBonusAvailable ?? false,
    pending: claim.isPending,
    claim: () => claim.mutate(),
  };
}
