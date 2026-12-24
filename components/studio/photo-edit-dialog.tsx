"use client";

import { useEffect, useId, useState } from "react";
import { toast } from "sonner";
import { PhotoCard } from "@/components/cards/photo-card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogFooter,
} from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/field";
import type { Rarity } from "@/lib/constants/rarity";
import { errorMessage, trpc } from "@/lib/trpc/client";
import { RarityPicker } from "./rarity-picker";

export type EditablePhoto = {
  id: string;
  name: string;
  description: string | null;
  rarity: Rarity;
  imageUrl: string;
  bonusGranted: number;
  /** 削除できない理由（削除できるなら null） */
  locked: string | null;
};

export function PhotoEditDialog({
  photo,
  onOpenChange,
  onDelete,
}: {
  photo: EditablePhoto | null;
  onOpenChange: (open: boolean) => void;
  onDelete: (photo: EditablePhoto) => void;
}) {
  const id = useId();
  const utils = trpc.useUtils();
  const update = trpc.image.update.useMutation();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [rarity, setRarity] = useState<Rarity>("N");

  useEffect(() => {
    if (photo) {
      setName(photo.name);
      setDescription(photo.description ?? "");
      setRarity(photo.rarity);
    }
  }, [photo]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!photo) return;
    try {
      await update.mutateAsync({ id: photo.id, name, description, rarity });
      toast.success("カードを更新しました");
      void utils.image.mine.invalidate();
      void utils.pack.invalidate();
      void utils.collection.invalidate();
      onOpenChange(false);
    } catch (error) {
      toast.error(errorMessage(error, "更新に失敗しました"));
    }
  };

  return (
    <Dialog open={!!photo} onOpenChange={onOpenChange}>
      {photo && (
        <DialogContent title="カードを編集" className="max-w-2xl">
          <form onSubmit={save} className="flex min-h-0 flex-1 flex-col">
            <DialogBody className="grid gap-5 sm:grid-cols-[180px_1fr]">
              <div className="mx-auto w-36 sm:w-full">
                <PhotoCard
                  card={{
                    name: name || "タイトルなし",
                    imageUrl: photo.imageUrl,
                    rarity,
                  }}
                  sizes="180px"
                />
              </div>
              <div className="min-w-0 space-y-4">
                <Field
                  label="タイトル"
                  htmlFor={`${id}-name`}
                  counter={{ value: name.length, max: 40 }}
                >
                  <Input
                    id={`${id}-name`}
                    value={name}
                    maxLength={40}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </Field>
                <Field label="レア度">
                  <RarityPicker value={rarity} onChange={setRarity} />
                </Field>
                <Field
                  label="ひとこと（任意）"
                  htmlFor={`${id}-desc`}
                  counter={{ value: description.length, max: 200 }}
                >
                  <Textarea
                    id={`${id}-desc`}
                    value={description}
                    maxLength={200}
                    rows={3}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </Field>
                {photo.locked && (
                  <p className="text-ink-2 text-xs">{photo.locked}</p>
                )}
              </div>
            </DialogBody>
            <DialogFooter>
              <Button
                variant="danger"
                className="mr-auto -ml-3 px-3"
                disabled={!!photo.locked}
                onClick={() => onDelete(photo)}
              >
                削除
              </Button>
              <DialogClose asChild>
                <Button variant="ghost">やめる</Button>
              </DialogClose>
              <Button type="submit" disabled={!name.trim() || update.isPending}>
                {update.isPending ? "保存中…" : "保存"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      )}
    </Dialog>
  );
}
