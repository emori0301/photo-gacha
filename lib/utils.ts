import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPercent(value: number) {
  const rounded = Math.round(value * 10) / 10;
  return `${Number.isInteger(rounded) ? rounded : rounded.toFixed(1)}%`;
}

export function formatDate(date: Date | string) {
  return new Intl.DateTimeFormat("ja-JP", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(date));
}

/** カメラやスマホが付ける、意味のない名前かどうか（IMG_1234 や PXL_20250921_093012345.MP など） */
function isCameraName(base: string) {
  if (/^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f-]{8,}$/i.test(base)) return true;
  const rest = base
    .replace(
      /mvimg|img|image|photo|picture|screenshot|dsc[fn]?|pxl|received|portrait|original|edited|cover|night|hdr|mp/gi,
      "",
    )
    .replace(/[\d\s_~().-]+/g, "");
  return rest === "";
}

/**
 * ファイル名からカードのタイトルの初期値を作る。
 * カメラが付けた番号だけの名前は、読める日付（撮った日）に置き換える。日付がわからなければ「無題」。
 */
export function titleFromFilename(
  name: string,
  lastModified?: number,
  now = Date.now(),
) {
  const base = name.replace(/\.[^.]+$/, "").trim();
  if (!isCameraName(base)) return base.slice(0, 40);
  const inName = base.match(/(20\d{2})[-_]?([01]\d)[-_]?([0-3]\d)/);
  if (inName) {
    const [month, day] = [Number(inName[2]), Number(inName[3])];
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${month}月${day}日の写真`;
    }
  }
  // 選んだ瞬間の時刻を入れるブラウザがあるので、ついさっきの日時は撮った日とみなさない
  if (lastModified && now - lastModified > 60 * 60 * 1000) {
    const date = new Date(lastModified);
    return `${date.getMonth() + 1}月${date.getDate()}日の写真`;
  }
  return "無題";
}
