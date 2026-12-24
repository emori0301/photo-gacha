/** パックを選んだ状態で開くリンク */
export function packUrl(packId: string) {
  return `${window.location.origin}/?pack=${encodeURIComponent(packId)}`;
}

/**
 * パックのリンクを送る。スマホでは共有メニューを開き、無ければリンクをコピーする。
 * 共有メニューを閉じただけのときは "cancelled" を返す。
 */
export async function sharePack(pack: {
  id: string;
  name: string;
}): Promise<"shared" | "copied" | "cancelled"> {
  const url = packUrl(pack.id);
  const data = { title: pack.name, text: `「${pack.name}」のガチャ`, url };
  // PC の共有メニューは送り先が限られるので、指で触る端末だけで使う
  const touch = window.matchMedia("(pointer: coarse)").matches;
  if (touch && navigator.share) {
    try {
      await navigator.share(data);
      return "shared";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return "cancelled";
      }
      // 共有できない環境ではコピーに切り替える
    }
  }
  await navigator.clipboard.writeText(url);
  return "copied";
}
