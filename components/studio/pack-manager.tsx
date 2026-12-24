"use client";

import { Plus, Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { EmptyState, Skeleton } from "@/components/common/empty-state";
import { ShareButton } from "@/components/common/share-button";
import { CapsuleMark } from "@/components/shell/logo";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
} from "@/components/ui/dialog";
import { PACK_CREATE_REWARD } from "@/lib/constants/points";
import { errorMessage, trpc } from "@/lib/trpc/client";
import {
  type CreatedPack,
  type EditablePack,
  PackEditorDialog,
} from "./pack-editor-dialog";

export function PackManager({
  starter,
  onStarterUsed,
  onGoToPhotos,
}: {
  /** 開いてすぐに、このカードを入れたパックを作り始める */
  starter: string[] | null;
  onStarterUsed: () => void;
  onGoToPhotos: () => void;
}) {
  const utils = trpc.useUtils();
  const packs = trpc.pack.mine.useQuery();
  const photos = trpc.image.mine.useQuery();
  const remove = trpc.pack.delete.useMutation();

  const [editor, setEditor] = useState<{
    open: boolean;
    pack: EditablePack | null;
    imageIds: string[];
  }>({ open: false, pack: null, imageIds: [] });
  const [created, setCreated] = useState<CreatedPack | null>(null);
  const [deleting, setDeleting] = useState<{
    id: string;
    name: string;
    bonus: number;
  } | null>(null);

  const photoList = photos.data ?? [];

  const openEditor = (pack: EditablePack | null, imageIds: string[] = []) =>
    setEditor({ open: true, pack, imageIds });

  useEffect(() => {
    if (!starter) return;
    // 直前の「カードにしました」が、開いた画面の見出しに重ならないようにする
    toast.dismiss();
    setEditor({ open: true, pack: null, imageIds: starter });
    onStarterUsed();
  }, [starter, onStarterUsed]);

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await remove.mutateAsync({ id: deleting.id });
      toast.success("パックを削除しました");
      void utils.pack.invalidate();
      void utils.image.mine.invalidate();
      void utils.user.me.invalidate();
      void utils.collection.stats.invalidate();
    } catch (error) {
      toast.error(errorMessage(error, "削除に失敗しました"));
    } finally {
      setDeleting(null);
    }
  };

  if (packs.isLoading || photos.isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
      </div>
    );
  }

  if (photoList.length === 0) {
    return (
      <EmptyState
        title="まずは写真をカードにしましょう"
        action={<Button onClick={onGoToPhotos}>写真を選ぶ</Button>}
      >
        パックには自分のカードを入れます。1枚からでも作れます。
      </EmptyState>
    );
  }

  return (
    <div>
      {!packs.data?.length ? (
        <EmptyState
          title="まだパックがありません"
          action={
            <Button onClick={() => openEditor(null)}>
              <Plus />
              新しいパック
            </Button>
          }
        >
          作ると +{PACK_CREATE_REWARD}
          pt。リンクを送って友だちに引いてもらえます。
        </EmptyState>
      ) : (
        <>
          <Button
            className="mb-4 w-full sm:w-auto"
            onClick={() => openEditor(null)}
          >
            <Plus />
            新しいパック（+{PACK_CREATE_REWARD}pt）
          </Button>
          <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {packs.data.map((pack) => (
              <li key={pack.id} className="rounded-2xl bg-card p-3.5">
                <div className="flex items-center gap-3.5">
                  <div className="relative size-18 shrink-0 overflow-hidden rounded-xl bg-paper-2">
                    {pack.thumbnailUrl ? (
                      <Image
                        src={pack.thumbnailUrl}
                        alt=""
                        fill
                        sizes="72px"
                        className="object-cover"
                      />
                    ) : (
                      <CapsuleMark className="absolute inset-0 m-auto size-9" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-extrabold text-[17px]">
                      {pack.name}
                    </p>
                    <p className="mt-0.5 truncate text-ink-2 text-sm">
                      {pack.imageIds.length}枚入り
                      {pack.description && ` ・ ${pack.description}`}
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex gap-2">
                  <ShareButton pack={pack} size="sm" className="flex-1" />
                  <Button
                    variant="secondary"
                    size="sm"
                    className="flex-1"
                    onClick={() => openEditor(pack)}
                  >
                    編集
                  </Button>
                  <Button
                    variant="danger"
                    size="icon-sm"
                    aria-label={`${pack.name} を削除`}
                    onClick={() =>
                      setDeleting({
                        id: pack.id,
                        name: pack.name,
                        bonus: pack.bonusGranted,
                      })
                    }
                  >
                    <Trash2 />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      <PackEditorDialog
        open={editor.open}
        onOpenChange={(open) => setEditor((e) => ({ ...e, open }))}
        pack={editor.pack}
        initialImageIds={editor.imageIds}
        photos={photoList}
        onCreated={setCreated}
      />

      <Dialog open={!!created} onOpenChange={(o) => !o && setCreated(null)}>
        {created && (
          <DialogContent title="パックを作りました" className="max-w-sm">
            <DialogBody className="pt-2">
              <p className="leading-relaxed">
                「{created.name}
                」がガチャに並びました。リンクを送ると、友だちがこのパックを開けます。
              </p>
              <p className="mt-2 text-ink-2 text-sm">
                {created.bonusGranted > 0
                  ? `作ったボーナス +${created.bonusGranted}pt`
                  : "今日の作成ボーナスは上限に達しています"}
              </p>
            </DialogBody>
            <DialogFooter>
              <Button asChild variant="ghost">
                <Link href={`/?pack=${created.id}`}>自分で引いてみる</Link>
              </Button>
              <ShareButton pack={created} variant="primary" />
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`「${deleting?.name ?? ""}」を削除しますか？`}
        confirmLabel="削除する"
        pending={remove.isPending}
        onConfirm={confirmDelete}
      >
        {deleting?.bonus
          ? `作成ボーナスの ${deleting.bonus}pt を返却します。`
          : ""}
        すでに引かれたカードは、引いた人の図鑑に残ります。
      </ConfirmDialog>
    </div>
  );
}
