"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { PageTitle } from "@/components/common/empty-state";
import { Segmented } from "@/components/ui/segmented";
import { PackManager } from "./pack-manager";
import { PhotoList } from "./photo-list";
import { PhotoUploader } from "./photo-uploader";

type Tab = "photos" | "packs";

export function StudioView() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const tab: Tab = params.get("tab") === "packs" ? "packs" : "photos";
  // カードを作った直後に「この写真でパックを作る」を選んだときの、入れるカード
  const [starter, setStarter] = useState<string[] | null>(null);

  const setTab = (next: Tab) => {
    router.replace(next === "photos" ? pathname : `${pathname}?tab=${next}`, {
      scroll: false,
    });
  };

  return (
    <>
      <PageTitle
        title="つくる"
        lead={
          tab === "photos"
            ? "写真を選ぶと、1枚ずつカードになります。"
            : "カードをまとめると、みんなが引けるガチャになります。"
        }
        action={
          <Segmented
            label="つくるもの"
            value={tab}
            onChange={setTab}
            options={[
              { value: "photos", label: "カード" },
              { value: "packs", label: "パック" },
            ]}
          />
        }
      />
      {tab === "photos" ? (
        <>
          <PhotoUploader
            onMakePack={(imageIds) => {
              setStarter(imageIds);
              setTab("packs");
            }}
          />
          <PhotoList />
        </>
      ) : (
        <PackManager
          starter={starter}
          onStarterUsed={() => setStarter(null)}
          onGoToPhotos={() => setTab("photos")}
        />
      )}
    </>
  );
}
