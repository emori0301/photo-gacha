import { VISITOR_COOKIE } from "@/lib/visitor";

/**
 * このブラウザで使ったことがある、という印を残す。
 * ログイン画面を、初めての人には登録から、使ったことのある人にはログインから見せるために使う。
 */
export function rememberVisitor() {
  // biome-ignore lint/suspicious/noDocumentCookie: Cookie Store API が無いブラウザ（古い Safari）でも動かす
  document.cookie = `${VISITOR_COOKIE}=1; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
}
