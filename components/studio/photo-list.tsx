"use client";

import { useState } from "react";
import { toast } from "sonner";
import { PhotoCard } from "@/components/cards/photo-card";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Skeleton } from "@/components/common/empty-state";
import { errorMessage, trpc } from "@/lib/trpc/client";
import { type EditablePhoto, PhotoEditDialog } from "./photo-edit-dialog";

export function PhotoList() {
  const utils = trpc.useUtils();
  const photos = trpc.image.mine.useQuery();
  const remove = trpc.image.delete.useMutation();
  const [editing, setEditing] = useState<EditablePhoto | null>(null);
  const [deleting, setDeleting] = useState<{
    id: string;
    name: string;
    bonus: number;
  } | null>(null);

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await remove.mutateAsync({ id: deleting.id });
      toast.success("カードを削除しました");
      void utils.image.mine.invalidate();
      void utils.user.me.invalidate();
    } catch (error) {
      toast.error(errorMessage(error, "削除に失敗しました"));
    } finally {
      setDeleting(null);
    }
  };

  if (!photos.isLoading && !photos.data?.length) return null;

  return (
    <section aria-labelledby="my-photos" className="mt-8">
      <h2 id="my-photos" className="mb-3 font-extrabold text-lg">
        作ったカード
        <span className="ml-1.5 font-normal text-ink-2 text-sm tabular-nums">
          {photos.data?.length ?? ""}
        </span>
      </h2>
      <ul className="grid grid-cols-3 gap-x-2.5 gap-y-4 sm:grid-cols-4 sm:gap-x-3 md:grid-cols-5 lg:grid-cols-6">
        {photos.isLoading
          ? ["a", "b", "c"].map((k) => (
              <li key={k}>
                <Skeleton className="aspect-5/7 rounded-md" />
              </li>
            ))
          : photos.data?.map((photo) => {
              const inPack = photo._count.packImages;
              const pulled = photo._count.collections;
              return (
                <li key={photo.id}>
                  <button
                    type="button"
                    onClick={() =>
                      setEditing({
                        ...photo,
                        locked:
                          inPack > 0
                            ? "パックに入っているカードは削除できません。先にパックから外してください。"
                            : pulled > 0
                              ? "だれかが引いたカードは削除できません。"
                              : null,
                      })
                    }
                    aria-label={`${photo.name}を編集`}
                    className="block w-full rounded-md text-left"
                  >
                    <PhotoCard
                      card={photo}
                      sizes="(min-width: 1024px) 170px, 33vw"
                    />
                  </button>
                  <p className="mt-1.5 text-center text-ink-2 text-xs">
                    {pulled > 0
                      ? `${pulled}人が持っている`
                      : inPack > 0
                        ? "まだ引かれていない"
                        : "パックに入れていない"}
                  </p>
                </li>
              );
            })}
      </ul>

      <PhotoEditDialog
        photo={editing}
        onOpenChange={(o) => !o && setEditing(null)}
        onDelete={(photo) => {
          setEditing(null);
          setDeleting({
            id: photo.id,
            name: photo.name,
            bonus: photo.bonusGranted,
          });
        }}
      />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`「${deleting?.name ?? ""}」を削除しますか？`}
        confirmLabel="削除する"
        pending={remove.isPending}
        onConfirm={confirmDelete}
      >
        {deleting?.bonus
          ? `登録ボーナスの ${deleting.bonus}pt を返却します。`
          : ""}
        この操作は取り消せません。
      </ConfirmDialog>
    </section>
  );
}
