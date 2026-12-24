"use client";

import { Plus, X } from "lucide-react";
import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";
import { PhotoCard } from "@/components/cards/photo-card";
import { AddPhotoIcon } from "@/components/shell/icons";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/field";
import {
  ACCEPT_IMAGES,
  checkImageFile,
  MAX_UPLOAD_MB,
  uploadImage,
} from "@/lib/client/upload";
import {
  IMAGE_REWARD_DAILY_LIMIT,
  IMAGE_UPLOAD_REWARD,
} from "@/lib/constants/points";
import type { Rarity } from "@/lib/constants/rarity";
import { suggestRarities } from "@/lib/gacha";
import { errorMessage, trpc } from "@/lib/trpc/client";
import { cn, titleFromFilename } from "@/lib/utils";
import { RarityPicker } from "./rarity-picker";

/** 一度に選べる枚数。多すぎるとスマホのメモリが足りなくなる */
const MAX_DRAFTS = 30;

type Draft = {
  key: string;
  file: File;
  preview: string;
  name: string;
  description: string;
  rarity: Rarity;
  /** 送ったあとカードにする段階で失敗したとき、写真を送り直さずに済むよう覚えておく */
  imageUrl?: string;
  error?: string;
};

type Made = { id: string; preview: string };

export function PhotoUploader({
  onMakePack,
}: {
  /** いま作ったカードを入れたパックを作り始める */
  onMakePack: (imageIds: string[]) => void;
}) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const utils = trpc.useUtils();
  const create = trpc.image.create.useMutation();

  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [made, setMade] = useState<Made[]>([]);
  const [dragging, setDragging] = useState(false);
  const [sending, setSending] = useState<{
    done: number;
    total: number;
  } | null>(null);

  // プレビュー用 URL は、この画面を離れるときにまとめて片付ける
  const urls = useRef<string[]>([]);
  useEffect(
    () => () => {
      for (const url of urls.current) URL.revokeObjectURL(url);
    },
    [],
  );

  const choose = (files: FileList | null) => {
    if (!files?.length) return;
    const problems = new Set<string>();
    const added: Draft[] = [];
    for (const file of files) {
      const problem = checkImageFile(file);
      if (problem) {
        problems.add(problem);
        continue;
      }
      if (drafts.length + added.length >= MAX_DRAFTS) {
        problems.add(`一度に選べるのは${MAX_DRAFTS}枚までです`);
        break;
      }
      const preview = URL.createObjectURL(file);
      urls.current.push(preview);
      added.push({
        key: preview,
        file,
        preview,
        name: titleFromFilename(file.name, file.lastModified),
        description: "",
        rarity: "N",
      });
    }
    for (const problem of problems) toast.error(problem);
    if (added.length) {
      setMade([]);
      setDrafts((prev) => [...prev, ...added]);
    }
    if (inputRef.current) inputRef.current.value = "";
  };

  const edit = (key: string, patch: Partial<Draft>) =>
    setDrafts((prev) =>
      prev.map((d) => (d.key === key ? { ...d, ...patch } : d)),
    );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending || !drafts.length || drafts.some((d) => !d.name.trim())) return;
    const queue = drafts;
    const done: Made[] = [];
    let bonus = 0;
    setSending({ done: 0, total: queue.length });
    // 1 枚ずつ送る。途中で失敗しても残りは続け、失敗した写真だけを画面に残す
    for (const [i, draft] of queue.entries()) {
      let imageUrl = draft.imageUrl;
      try {
        imageUrl ??= await uploadImage(draft.file);
        const created = await create.mutateAsync({
          name: draft.name,
          description: draft.description,
          imageUrl,
          rarity: draft.rarity,
        });
        bonus += created.bonusGranted;
        done.push({ id: created.id, preview: draft.preview });
        setDrafts((prev) => prev.filter((d) => d.key !== draft.key));
      } catch (error) {
        edit(draft.key, {
          imageUrl,
          error: errorMessage(error, "カードにできませんでした"),
        });
      }
      setSending({ done: i + 1, total: queue.length });
    }
    void utils.user.me.invalidate();
    // 続けてパックを作るときに、いま作ったカードが一覧に入っているようにする
    await utils.image.mine.invalidate();
    setSending(null);
    setMade(done);
    if (done.length) {
      toast.success(
        `${done.length}枚をカードにしました${bonus > 0 ? `（+${bonus}pt）` : ""}`,
      );
    }
    if (done.length < queue.length) {
      toast.error(`${queue.length - done.length}枚はカードにできませんでした`);
    }
  };

  const picker = (
    <input
      ref={inputRef}
      id={`${id}-file`}
      type="file"
      accept={ACCEPT_IMAGES}
      multiple
      className="sr-only"
      onChange={(e) => choose(e.target.files)}
    />
  );
  const drop = {
    onDragOver: (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(true);
    },
    onDragLeave: () => setDragging(false),
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      choose(e.dataTransfer.files);
    },
  };

  if (drafts.length === 0) {
    return (
      <div className="group space-y-3">
        {made.length > 0 && (
          <section
            aria-label="いま作ったカード"
            className="flex flex-col gap-x-4 gap-y-3 rounded-2xl bg-card p-4 sm:flex-row sm:items-center"
          >
            <ul className="flex" aria-hidden>
              {made.slice(0, 5).map((m) => (
                <li
                  key={m.id}
                  className="-ml-3 size-14 overflow-hidden rounded-lg ring-2 ring-card first:ml-0"
                >
                  <Image
                    src={m.preview}
                    alt=""
                    width={56}
                    height={56}
                    unoptimized
                    className="size-full object-cover"
                  />
                </li>
              ))}
            </ul>
            <p className="flex-1 text-sm">
              <b>つぎはパックにまとめましょう。</b>
              <br />
              パックに入れると、みんなが引けるようになります。
            </p>
            <Button
              className="w-full sm:w-auto"
              onClick={() => onMakePack(made.map((m) => m.id))}
            >
              この{made.length}枚でパックを作る
            </Button>
          </section>
        )}
        <label
          htmlFor={`${id}-file`}
          {...drop}
          className={cn(
            "flex w-full flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed px-4 py-8 text-center transition-colors",
            dragging
              ? "border-red bg-red-soft"
              : "border-ink/25 bg-card hover:border-ink/50",
            // 実体の input は視覚的に隠しているので、フォーカスはラベル側に表示する
            "group-has-[input:focus-visible]:outline-3 group-has-[input:focus-visible]:outline-ink group-has-[input:focus-visible]:outline-offset-2",
          )}
        >
          <AddPhotoIcon className="mb-1 size-9 text-red" />
          <span className="font-extrabold text-lg">写真を選ぶ</span>
          <span className="text-ink-2 text-sm">
            まとめて{MAX_DRAFTS}枚まで選べます
            <br />
            1枚ごとに +{IMAGE_UPLOAD_REWARD}pt（1日{IMAGE_REWARD_DAILY_LIMIT}
            枚分）
          </span>
          <span className="hidden text-ink-3 text-xs lg:block">
            ここにドラッグしても選べます。1枚{MAX_UPLOAD_MB}MBまで
          </span>
        </label>
        {picker}
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-extrabold text-lg">{drafts.length}枚を選択中</h2>
        <div className="flex gap-1">
          {drafts.length > 1 && (
            <Button
              variant="secondary"
              size="sm"
              disabled={!!sending}
              onClick={() => {
                const rarities = suggestRarities(drafts.length);
                setDrafts((prev) =>
                  prev.map((d, i) => ({ ...d, rarity: rarities[i] })),
                );
              }}
            >
              レア度をおまかせ
            </Button>
          )}
          <Button
            variant="secondary"
            size="sm"
            disabled={!!sending}
            onClick={() => inputRef.current?.click()}
          >
            <Plus />
            追加
          </Button>
        </div>
      </div>
      <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {drafts.map((draft) => (
          <DraftRow
            key={draft.key}
            draft={draft}
            disabled={!!sending}
            onEdit={(patch) => edit(draft.key, patch)}
            onRemove={() =>
              setDrafts((prev) => prev.filter((d) => d.key !== draft.key))
            }
          />
        ))}
      </ul>
      {/* 何十枚選んでも、押すボタンはいつも手元にあるようにする */}
      <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 -mx-4 mt-3 flex gap-2 bg-paper px-4 py-3 md:bottom-0">
        <Button
          variant="ghost"
          disabled={!!sending}
          onClick={() => setDrafts([])}
        >
          やめる
        </Button>
        <Button
          type="submit"
          className="flex-1 lg:flex-none lg:px-10"
          disabled={!!sending || drafts.some((d) => !d.name.trim())}
        >
          {sending
            ? `送っています… ${sending.done}/${sending.total}`
            : `${drafts.length}枚をカードにする`}
        </Button>
      </div>
      {picker}
    </form>
  );
}

function DraftRow({
  draft,
  disabled,
  onEdit,
  onRemove,
}: {
  draft: Draft;
  disabled: boolean;
  onEdit: (patch: Partial<Draft>) => void;
  onRemove: () => void;
}) {
  const id = useId();
  const [withNote, setWithNote] = useState(false);
  return (
    <li className="relative flex gap-3.5 rounded-2xl bg-card p-3.5">
      <div className="w-[104px] shrink-0 sm:w-[124px]">
        <PhotoCard
          card={{
            name: draft.name || "タイトルなし",
            imageUrl: draft.preview,
            rarity: draft.rarity,
          }}
          unoptimized
          sizes="124px"
        />
      </div>
      <fieldset disabled={disabled} className="min-w-0 flex-1 space-y-2.5">
        <legend className="sr-only">{draft.name}</legend>
        <div>
          <div className="flex h-7 items-center justify-between">
            <label htmlFor={`${id}-name`} className="font-bold text-sm">
              タイトル
            </label>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`${draft.name || "この写真"}を外す`}
              className="-mr-2"
              onClick={onRemove}
            >
              <X />
            </Button>
          </div>
          <Input
            id={`${id}-name`}
            value={draft.name}
            maxLength={40}
            onChange={(e) => onEdit({ name: e.target.value })}
            aria-invalid={!draft.name.trim()}
            className="px-3"
          />
        </div>
        <RarityPicker
          value={draft.rarity}
          onChange={(rarity) => onEdit({ rarity })}
        />
        {withNote ? (
          <div>
            <label htmlFor={`${id}-desc`} className="font-bold text-sm">
              ひとこと
            </label>
            <Textarea
              id={`${id}-desc`}
              value={draft.description}
              maxLength={200}
              rows={2}
              onChange={(e) => onEdit({ description: e.target.value })}
              placeholder="撮ったときのこと"
              className="mt-1 px-3"
            />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setWithNote(true)}
            className="py-1 text-ink-2 text-sm underline underline-offset-4 hover:text-ink"
          >
            ひとことを足す
          </button>
        )}
        {draft.error && (
          <p role="alert" className="font-bold text-red-deep text-sm">
            {draft.error}
          </p>
        )}
      </fieldset>
    </li>
  );
}
