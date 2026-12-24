/**
 * アプリのアイコン（ホーム画面・PWA・ファビコン）を作り直す。
 * ロゴ（components/shell/logo.tsx の CapsuleMark）を変えたら、ここの図形も合わせて `npm run icons` を実行する。
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const INK = "#1a1c1e";
const RED = "#d7321f";
const WHITE = "#ffffff";
const GROUND = "#e3e6e8";

/** CapsuleMark と同じ図形（32×32） */
function capsule() {
  return [
    `<circle cx="16" cy="16" r="14" fill="${WHITE}"/>`,
    `<path d="M2 16a14 14 0 0 1 28 0Z" fill="${RED}"/>`,
    `<path d="M2 16h28" stroke="${INK}" stroke-opacity=".4" stroke-width="1.2"/>`,
    `<circle cx="16" cy="16" r="13.5" fill="none" stroke="${INK}" stroke-opacity=".32"/>`,
    `<path d="M7.6 11.2a10 10 0 0 1 4.6-4.4" stroke="#fff" stroke-width="1.8" stroke-linecap="round" fill="none" opacity=".75"/>`,
  ].join("");
}

/**
 * 画面の地と同じ灰色の上にカプセル。512×512。
 * 角丸なしのものはマスカブル（OS が丸や角丸で切り抜く）用。カプセルは切り抜かれない中央 80% の円に収まる大きさ。
 */
function tile({ rounded }: { rounded: boolean }) {
  const size = 400;
  const offset = (512 - size) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<rect width="512" height="512" rx="${rounded ? 112 : 0}" fill="${GROUND}"/>
<g transform="translate(${offset} ${offset}) scale(${size / 32})">${capsule()}</g>
</svg>`;
}

const markSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">${capsule()}</svg>`;

function png(svg: string, size: number) {
  return sharp(Buffer.from(svg), { density: 384 })
    .resize(size, size)
    .png({ compressionLevel: 9 })
    .toBuffer();
}

/** PNG を並べた .ico を作る（PNG 入りの ICO はすべての現行ブラウザが読める） */
function ico(images: { size: number; data: Buffer }[]) {
  const header = Buffer.alloc(6 + images.length * 16);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2); // 1 = アイコン
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach(({ size, data }, i) => {
    const entry = 6 + i * 16;
    header.writeUInt8(size >= 256 ? 0 : size, entry);
    header.writeUInt8(size >= 256 ? 0 : size, entry + 1);
    header.writeUInt8(0, entry + 2);
    header.writeUInt8(0, entry + 3);
    header.writeUInt16LE(1, entry + 4);
    header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(data.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += data.length;
  });
  return Buffer.concat([header, ...images.map((image) => image.data)]);
}

async function main() {
  const root = path.join(__dirname, "..");
  const app = path.join(root, "app");
  const icons = path.join(root, "public", "icons");
  await mkdir(icons, { recursive: true });

  const rounded = tile({ rounded: true });
  const square = tile({ rounded: false });
  const files: [string, Buffer | string][] = [
    // ブラウザのタブ（next が <link rel="icon"> を出す）
    [path.join(app, "icon.svg"), `${markSvg}\n`],
    [
      path.join(app, "favicon.ico"),
      ico(
        await Promise.all(
          [16, 32, 48].map(async (size) => ({
            size,
            data: await png(markSvg, size),
          })),
        ),
      ),
    ],
    // iPhone のホーム画面（角は iOS が丸めるので四角のまま）
    [path.join(app, "apple-icon.png"), await png(square, 180)],
    // app/manifest.ts から参照する
    [path.join(icons, "icon-192.png"), await png(rounded, 192)],
    [path.join(icons, "icon-512.png"), await png(rounded, 512)],
    [path.join(icons, "icon-maskable-512.png"), await png(square, 512)],
  ];
  for (const [file, data] of files) {
    await writeFile(file, data);
    console.log(path.relative(root, file));
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
