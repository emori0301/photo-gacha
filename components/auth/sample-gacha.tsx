"use client";

import { useEffect, useRef, useState } from "react";
import {
  GachaMachine,
  type MachinePhase,
} from "@/components/gacha/gacha-machine";
import {
  type RevealCard,
  RevealOverlay,
} from "@/components/gacha/reveal-overlay";
import { Button } from "@/components/ui/button";

const CREDIT = "見本の写真";

const COFFEE = {
  id: "coffee",
  name: "いつもの喫茶店",
  description: null,
  imageUrl: "/sample/coffee.webp",
  rarity: "N",
  creatorName: null,
  credit: CREDIT,
} as const;

/** 見本は毎回同じ 5 枚。めくる楽しさと、かぶり・レア度の見え方がひと通りわかる並びにしている */
const CARDS: RevealCard[] = [
  { ...COFFEE, isNew: true, owned: 1 },
  {
    id: "stars",
    name: "星がよく見えた夜",
    description: null,
    imageUrl: "/sample/stars.webp",
    rarity: "R",
    creatorName: null,
    credit: CREDIT,
    isNew: true,
    owned: 1,
  },
  { ...COFFEE, isNew: false, owned: 2 },
  {
    id: "rocket",
    name: "打ち上げの日",
    description: null,
    imageUrl: "/sample/rocket.webp",
    rarity: "SR",
    creatorName: null,
    credit: CREDIT,
    isNew: true,
    owned: 1,
  },
  {
    id: "cat",
    name: "ねむい顔",
    description: null,
    imageUrl: "/sample/cat.webp",
    rarity: "UR",
    creatorName: null,
    credit: CREDIT,
    isNew: true,
    owned: 1,
  },
];

const PACK = { name: "見本のガチャ", thumbnailUrl: "/sample/cover.webp" };

/** 登録する前に、どんなアプリかを 1 回まわして確かめられる台。サーバーには何も送らない */
export function SampleGacha({ onStart }: { onStart: () => void }) {
  const [phase, setPhase] = useState<MachinePhase>("idle");
  const [revealOpen, setRevealOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const turn = () => {
    if (phase !== "idle") return;
    setPhase("turning");
    timer.current = setTimeout(() => setPhase("capsule"), 900);
  };
  const openCapsule = () => {
    if (phase !== "capsule") return;
    setPhase("opening");
    timer.current = setTimeout(() => setRevealOpen(true), 420);
  };
  const close = () => {
    setRevealOpen(false);
    setPhase("idle");
  };

  return (
    <div>
      <GachaMachine
        pack={PACK}
        caption="登録しなくても回せます"
        price={`無料・${CARDS.length}枚`}
        phase={phase}
        best="UR"
        canTurn={phase === "idle"}
        onTurn={turn}
        onOpenCapsule={openCapsule}
      />
      <div className="mx-auto mt-4 grid w-full max-w-[320px] gap-2 lg:max-w-[360px]">
        {phase === "capsule" || phase === "opening" ? (
          <Button
            size="lg"
            onClick={openCapsule}
            disabled={phase === "opening"}
          >
            カプセルを開ける
          </Button>
        ) : (
          <Button size="lg" onClick={turn} disabled={phase !== "idle"}>
            {phase === "turning" ? "ガラガラ…" : "ためしに回す"}
          </Button>
        )}
      </div>
      <RevealOverlay
        open={revealOpen}
        packName={PACK.name}
        cards={CARDS}
        onClose={close}
        actions={
          <div className="text-center">
            <p className="mb-4 text-white/80">
              これを、自分や友だちの写真で遊べます。
              <span className="block text-sm text-white/60">
                見本ではかならずURが出ます
              </span>
            </p>
            <Button
              size="lg"
              onClick={() => {
                close();
                onStart();
              }}
            >
              登録してはじめる
            </Button>
          </div>
        }
      />
    </div>
  );
}
