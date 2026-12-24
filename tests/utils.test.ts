import { describe, expect, it } from "vitest";
import { titleFromFilename } from "@/lib/utils";

const NOW = new Date(2026, 11, 24, 12).getTime();
const title = (name: string, lastModified?: number) =>
  titleFromFilename(name, lastModified, NOW);

describe("titleFromFilename", () => {
  it("人が付けた名前は、拡張子を除いてそのまま使う", () => {
    expect(title("雨上がりの交差点.jpg")).toBe("雨上がりの交差点");
    expect(title("sapporo-2026.png")).toBe("sapporo-2026");
    expect(title("morning.coffee.webp")).toBe("morning.coffee");
    expect(title(`${"あ".repeat(60)}.jpg`)).toHaveLength(40);
  });

  it("カメラが付けた名前は、名前に入っている日付に置き換える", () => {
    expect(title("PXL_20250921_093012345.MP.jpg")).toBe("9月21日の写真");
    expect(title("IMG_20261203_181500.jpg")).toBe("12月3日の写真");
    expect(title("2026-01-05 10.20.30.png")).toBe("1月5日の写真");
  });

  it("名前に日付が無ければ、ファイルの日時を使う", () => {
    const taken = new Date(2026, 7, 14, 9).getTime();
    expect(title("IMG_1234.jpeg", taken)).toBe("8月14日の写真");
    expect(title("DSC_0042.JPG", taken)).toBe("8月14日の写真");
    expect(title("0f3c9a1e-8b1d-4c55-9f2a-1b2c3d4e5f60.jpg", taken)).toBe(
      "8月14日の写真",
    );
  });

  it("選んだ瞬間の日時しか無いときは、撮った日とみなさない", () => {
    expect(title("image.jpg", NOW - 1000)).toBe("無題");
    expect(title("IMG_1234.jpg")).toBe("無題");
    expect(title(".jpg")).toBe("無題");
  });

  it("日付に見えない数字は日付にしない", () => {
    expect(title("IMG_20269999.jpg")).toBe("無題");
  });
});
