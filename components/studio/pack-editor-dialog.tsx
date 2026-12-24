"use client";

import { Check, ImagePlus } from "lucide-react";
import Image from "next/image";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { PhotoCard } from "@/components/cards/photo-card";
import { RarityTag } from "@/components/cards/rarity";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogFooter,
} from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/field";
import {
  ACCEPT_IMAGES,
  checkImageFile,
  uploadImage,
} from "@/lib/client/upload";
import {
  compareRarity,
  DEFAULT_RARITY_RATES,
  RARITY_LIST,
  RATE_PRESETS,
  type Rarity,
  type RarityRates,
} from "@/lib/constants/rarity";
import { effectiveRates, isValidRarityRates } from "@/lib/gacha";
import { errorMessage, trpc } from "@/lib/trpc/client";
import { cn, formatPercent } from "@/lib/utils";
import { RateEditor } from "./rate-editor";

export type EditablePack = {
  id: string;
  name: string;
  description: string | null;
  thumbnailUrl: string | null;
  imageIds: string[];
  rarityRates: RarityRates;
};

export type CreatedPack = { id: string; name: string; bonusGranted: number };

type Photo = { id: string; name: string; imageUrl: string; rarity: Rarity };

export function PackEditorDialog({
  open,
  onOpenChange,
  pack,
  initialImageIds,
  photos,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** null なら新規作成 */
  pack: EditablePack | null;
  /** 新規作成のとき、最初から選んでおくカード */
  initialImageIds: string[];
  photos: Photo[];
  onCreated: (pack: CreatedPack) => void;
}) {
  const id = useId();
  const utils = trpc.useUtils();
  const create = trpc.pack.create.useMutation();
  const update = trpc.pack.update.useMutation();
  const coverInput = useRef<HTMLInputElement>(null);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  // null は「おまかせ」。入れるカードのうち一番レアな写真を使う
  const [cover, setCover] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [rates, setRates] = useState<RarityRates>(DEFAULT_RARITY_RATES);
  const [customRates, setCustomRates] = useState(false);
  const [autoBalance, setAutoBalance] = useState(true);
  const [filter, setFilter] = useState<Rarity | "ALL">("ALL");
  const [uploadingCover, setUploadingCover] = useState(false);
  const [triedSubmit, setTriedSubmit] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(pack?.name ?? "");
    setDescription(pack?.description ?? "");
    setCover(pack?.thumbnailUrl ?? null);
    setSelected(new Set(pack?.imageIds ?? initialImageIds));
    const initialRates = pack?.rarityRates ?? { ...DEFAULT_RARITY_RATES };
    setRates(initialRates);
    setCustomRates(!presetOf(initialRates));
    setFilter("ALL");
    setTriedSubmit(false);
  }, [open, pack, initialImageIds]);

  const countByRarity = useMemo(() => {
    const counts: Partial<Record<Rarity, number>> = {};
    for (const p of photos) {
      if (selected.has(p.id)) counts[p.rarity] = (counts[p.rarity] ?? 0) + 1;
    }
    return counts;
  }, [photos, selected]);

  const visiblePhotos =
    filter === "ALL" ? photos : photos.filter((p) => p.rarity === filter);
  const allVisibleSelected =
    visiblePhotos.length > 0 && visiblePhotos.every((p) => selected.has(p.id));
  // 選べる写真の中にカバーが無い（アップロードした画像など）場合も表示する
  const coverIsPhoto =
    cover !== null && photos.some((p) => p.imageUrl === cover);

  const chosen = photos.filter((p) => selected.has(p.id));
  const autoCover = [...chosen].sort((a, b) =>
    compareRarity(b.rarity, a.rarity),
  )[0]?.imageUrl;
  const odds = effectiveRates(
    rates,
    chosen.map((p) => p.rarity),
    countByRarity,
  );
  const preset = customRates ? null : presetOf(rates);

  const toggle = (photoId: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(photoId)) next.delete(photoId);
      else next.add(photoId);
      return next;
    });

  const toggleVisible = () =>
    setSelected((prev) => {
      const next = new Set(prev);
      for (const p of visiblePhotos) {
        if (allVisibleSelected) next.delete(p.id);
        else next.add(p.id);
      }
      return next;
    });

  const onCoverFile = async (file: File | undefined) => {
    if (!file) return;
    const problem = checkImageFile(file);
    if (problem) {
      toast.error(problem);
      return;
    }
    setUploadingCover(true);
    try {
      setCover(await uploadImage(file));
    } catch (error) {
      toast.error(errorMessage(error, "アップロードに失敗しました"));
    } finally {
      setUploadingCover(false);
      if (coverInput.current) coverInput.current.value = "";
    }
  };

  const problems = [
    !name.trim() && "パック名を入力してください",
    selected.size === 0 && "カードを 1 枚以上選んでください",
    !isValidRarityRates(rates) && "確率の合計を 100% にしてください",
  ].filter(Boolean) as string[];

  const pending = create.isPending || update.isPending;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setTriedSubmit(true);
    if (problems.length) return;
    const input = {
      name,
      description,
      thumbnailUrl: cover ?? autoCover ?? null,
      // 選択の順番ではなく一覧の並び順で保存する
      imageIds: chosen.map((p) => p.id),
      rarityRates: rates,
    };
    try {
      if (pack) {
        await update.mutateAsync({ id: pack.id, ...input });
        toast.success("パックを保存しました");
      } else {
        const created = await create.mutateAsync(input);
        onCreated({ ...created, name: name.trim() });
        void utils.user.me.invalidate();
      }
      void utils.pack.invalidate();
      void utils.image.mine.invalidate();
      void utils.collection.stats.invalidate();
      onOpenChange(false);
    } catch (error) {
      toast.error(errorMessage(error, "保存に失敗しました"));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={pack ? "パックを編集" : "新しいパック"}
        className="max-w-3xl"
        onInteractOutside={(e) => e.preventDefault()}
      >
        <form
          onSubmit={save}
          className="flex min-h-0 flex-1 flex-col"
          noValidate
        >
          <DialogBody className="space-y-7">
            <Field
              label="パック名"
              htmlFor={`${id}-name`}
              counter={{ value: name.length, max: 30 }}
              error={
                triedSubmit && !name.trim() && "パック名を入力してください"
              }
            >
              <Input
                id={`${id}-name`}
                value={name}
                maxLength={30}
                onChange={(e) => setName(e.target.value)}
                placeholder="例: 夏休みの記録"
                aria-invalid={triedSubmit && !name.trim()}
              />
            </Field>

            <fieldset className="min-w-0">
              <div className="mb-2 flex items-center justify-between gap-2">
                <legend className="float-left font-bold text-sm">
                  入れるカード
                  <span className="ml-2 font-normal text-ink-2 tabular-nums">
                    {photos.length}枚中 {selected.size}枚
                  </span>
                </legend>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={toggleVisible}
                  disabled={visiblePhotos.length === 0}
                >
                  {allVisibleSelected ? "全部外す" : "全部入れる"}
                </Button>
              </div>
              {photos.length > 12 && (
                <div className="mb-2 flex gap-1.5">
                  {(["ALL", ...RARITY_LIST] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      aria-pressed={filter === r}
                      onClick={() => setFilter(r)}
                      className={cn(
                        "h-9 flex-1 rounded-lg px-2 font-bold text-xs sm:flex-none sm:px-3.5",
                        filter === r
                          ? "bg-ink text-white"
                          : "bg-paper hover:bg-paper-2",
                      )}
                    >
                      {r === "ALL" ? "全部" : r}
                    </button>
                  ))}
                </div>
              )}
              {triedSubmit && selected.size === 0 && (
                <p
                  role="alert"
                  className="mb-2 font-bold text-red-deep text-sm"
                >
                  カードを 1 枚以上選んでください
                </p>
              )}
              <ul className="grid max-h-[320px] grid-cols-4 gap-2 overflow-y-auto rounded-xl bg-paper p-2 sm:grid-cols-6 md:grid-cols-7">
                {visiblePhotos.map((p) => {
                  const on = selected.has(p.id);
                  return (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() => toggle(p.id)}
                        aria-pressed={on}
                        aria-label={`${p.name}（${p.rarity}）`}
                        className={cn(
                          "relative block w-full rounded-md",
                          on ? "ring-[3px] ring-ink" : "opacity-60",
                        )}
                      >
                        <PhotoCard
                          card={p}
                          compact
                          tilt={false}
                          sizes="100px"
                        />
                        {on && (
                          <span className="absolute top-1 right-1 grid size-5 place-items-center rounded-full bg-ink text-white">
                            <Check className="size-3" strokeWidth={3.5} />
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
                {visiblePhotos.length === 0 && (
                  <li className="col-span-full py-6 text-center text-ink-2 text-sm">
                    このレア度のカードはありません
                  </li>
                )}
              </ul>
            </fieldset>

            <fieldset className="min-w-0">
              <legend className="mb-2 font-bold text-sm">レアの出やすさ</legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {RATE_PRESETS.map((p) => (
                  <ChoiceButton
                    key={p.id}
                    active={preset?.id === p.id}
                    label={p.label}
                    hint={p.hint}
                    onClick={() => {
                      setRates({ ...p.rates });
                      setCustomRates(false);
                    }}
                  />
                ))}
                <ChoiceButton
                  active={customRates}
                  label="自分で決める"
                  hint="数字で細かく変える"
                  onClick={() => setCustomRates(true)}
                />
              </div>
              {customRates ? (
                <div className="mt-4">
                  <RateEditor
                    rates={rates}
                    onChange={setRates}
                    autoBalance={autoBalance}
                    onAutoBalanceChange={setAutoBalance}
                    countByRarity={countByRarity}
                  />
                </div>
              ) : (
                chosen.length > 0 && (
                  <p className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-ink-2 text-sm">
                    このパックでは
                    {[...RARITY_LIST]
                      .reverse()
                      .filter((r) => odds[r])
                      .map((r) => (
                        <span
                          key={r}
                          className="inline-flex items-center gap-1 tabular-nums"
                        >
                          <RarityTag rarity={r} />
                          {formatPercent(odds[r] ?? 0)}
                        </span>
                      ))}
                  </p>
                )
              )}
            </fieldset>

            <fieldset className="min-w-0">
              <legend className="mb-2 font-bold text-sm">表紙</legend>
              <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto p-1">
                <CoverButton
                  active={cover === null}
                  label="表紙をおまかせにする"
                  src={autoCover ?? null}
                  onClick={() => setCover(null)}
                >
                  おまかせ
                </CoverButton>
                <button
                  type="button"
                  onClick={() => coverInput.current?.click()}
                  disabled={uploadingCover}
                  className="grid size-18 shrink-0 place-items-center rounded-xl bg-paper text-ink-2 hover:bg-paper-2"
                  aria-label="表紙の写真をアップロード"
                >
                  <ImagePlus
                    className={cn("size-5", uploadingCover && "animate-pulse")}
                  />
                </button>
                {cover && !coverIsPhoto && (
                  <CoverButton
                    active
                    label="アップロードした表紙"
                    src={cover}
                  />
                )}
                {photos.map((p) => (
                  <CoverButton
                    key={p.id}
                    active={cover === p.imageUrl}
                    label={`${p.name} を表紙にする`}
                    src={p.imageUrl}
                    onClick={() => setCover(p.imageUrl)}
                  />
                ))}
              </div>
              <p className="mt-1.5 text-ink-2 text-xs">
                おまかせでは、入れたカードのうち一番レアな写真になります。
              </p>
              <input
                ref={coverInput}
                type="file"
                accept={ACCEPT_IMAGES}
                className="sr-only"
                tabIndex={-1}
                aria-hidden
                onChange={(e) => onCoverFile(e.target.files?.[0])}
              />
            </fieldset>

            <Field
              label="説明（任意）"
              htmlFor={`${id}-desc`}
              counter={{ value: description.length, max: 120 }}
            >
              <Textarea
                id={`${id}-desc`}
                value={description}
                maxLength={120}
                rows={2}
                onChange={(e) => setDescription(e.target.value)}
              />
            </Field>
          </DialogBody>
          <DialogFooter>
            {triedSubmit && problems.length > 0 && (
              <p className="mr-auto font-bold text-red-deep text-sm">
                {problems[0]}
              </p>
            )}
            <DialogClose asChild>
              <Button variant="ghost">やめる</Button>
            </DialogClose>
            <Button type="submit" disabled={pending || uploadingCover}>
              {pending ? "保存中…" : pack ? "保存" : "パックを作る"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function presetOf(rates: RarityRates) {
  return RATE_PRESETS.find((p) =>
    RARITY_LIST.every((r) => p.rates[r] === rates[r]),
  );
}

function ChoiceButton({
  active,
  label,
  hint,
  onClick,
}: {
  active: boolean;
  label: string;
  hint: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "rounded-xl px-3 py-2.5 text-left transition-colors",
        active ? "bg-ink text-white" : "bg-paper hover:bg-paper-2",
      )}
    >
      <span className="block font-bold text-sm">{label}</span>
      <span
        className={cn(
          "mt-0.5 block text-xs",
          active ? "text-white/75" : "text-ink-2",
        )}
      >
        {hint}
      </span>
    </button>
  );
}

function CoverButton({
  active,
  label,
  src,
  onClick,
  children,
}: {
  active: boolean;
  label: string;
  src: string | null;
  onClick?: () => void;
  children?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={label}
      onClick={onClick}
      className={cn(
        "relative size-18 shrink-0 overflow-hidden rounded-xl bg-paper-2",
        active && "ring-[3px] ring-ink",
      )}
    >
      {src && (
        <Image src={src} alt="" fill sizes="72px" className="object-cover" />
      )}
      {children && (
        <span className="absolute inset-x-0 bottom-0 bg-ink py-1 text-center font-bold text-[11px] text-white leading-none">
          {children}
        </span>
      )}
    </button>
  );
}
