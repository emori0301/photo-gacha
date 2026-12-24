"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { useId, useRef, useState } from "react";
import { Logo } from "@/components/shell/logo";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Segmented } from "@/components/ui/segmented";
import { DEFAULT_USER_POINTS, PACK_OPEN_COST } from "@/lib/constants/points";
import { cn } from "@/lib/utils";
import { SampleGacha } from "./sample-gacha";

type Mode = "login" | "register";

export function LoginScreen({
  returning,
}: {
  /** このブラウザで使ったことがある。登録ではなくログインを先に見せる */
  returning: boolean;
}) {
  const router = useRouter();
  const invited = useSearchParams().has("pack");
  const [mode, setMode] = useState<Mode>(returning ? "login" : "register");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const formRef = useRef<HTMLDivElement>(null);
  const id = useId();

  const goToForm = (next: Mode) => {
    setMode(next);
    setError(null);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem =
      mode === "register" && !name.trim()
        ? "ニックネームを入力してください"
        : !email.trim()
          ? "メールアドレスを入力してください"
          : password.length < 8
            ? "パスワードは8文字以上で入力してください"
            : null;
    setError(problem);
    if (problem) return;
    setPending(true);
    try {
      const result = await signIn("credentials", {
        mode,
        email,
        password,
        name: mode === "register" ? name : "",
        redirect: false,
      });
      if (!result || result.error) {
        setError(
          result?.error && result.error !== "CredentialsSignin"
            ? result.error
            : "ログインできませんでした。もう一度お試しください",
        );
        setPending(false);
        return;
      }
      router.refresh();
    } catch {
      setError("通信に失敗しました。時間をおいて試してください");
      setPending(false);
    }
  };

  return (
    <div className="mx-auto min-h-dvh max-w-5xl px-safe pt-[env(safe-area-inset-top)] pb-12">
      <header className="flex h-14 items-center justify-between md:h-16">
        <Logo />
        {!returning && (
          <a
            href={`#${id}-form`}
            onClick={(e) => {
              e.preventDefault();
              goToForm("login");
            }}
            className="-mr-2 flex h-11 items-center rounded-xl px-2 font-bold text-ink-2 text-sm hover:text-ink"
          >
            ログイン
          </a>
        )}
      </header>

      <div className="grid grid-cols-1 gap-x-16 gap-y-8 lg:grid-cols-2 lg:pt-8">
        <section className={cn(returning && "hidden lg:block")}>
          <h1 className="mb-2 text-center font-extrabold text-[28px] leading-tight lg:text-3xl">
            <span className="inline-block">撮った写真が、</span>
            <span className="inline-block">ガチャになる。</span>
          </h1>
          <p className="mb-5 text-center text-ink-2">
            {invited
              ? "友だちからガチャが届いています。登録すると引けます。"
              : "友だちと写真を引き合う、カードのアプリです。"}
          </p>
          <SampleGacha onStart={() => goToForm("register")} />
        </section>

        {/* 上下中央にすると「はじめる」「ログイン」でフォームの高さが変わるたびに切り替えボタンが動くので、上からの位置を固定する */}
        <section
          ref={formRef}
          id={`${id}-form`}
          className="mx-auto w-full max-w-sm scroll-mt-4"
        >
          <Segmented
            label="はじめての人とログイン"
            value={mode}
            onChange={(m) => {
              setMode(m);
              setError(null);
            }}
            options={[
              { value: "register", label: "はじめる" },
              { value: "login", label: "ログイン" },
            ]}
            className="mb-3 w-full [&>button]:h-10 [&>button]:flex-1"
          />

          <form
            onSubmit={submit}
            className="space-y-4 rounded-2xl bg-card p-5"
            noValidate
          >
            <div>
              <h2 className="font-extrabold text-xl">
                {mode === "login" ? "おかえりなさい" : "アカウントを作る"}
              </h2>
              {mode === "register" && (
                <p className="mt-1 text-ink-2 text-sm">
                  無料です。登録すると {DEFAULT_USER_POINTS}pt もらえて、すぐに
                  {Math.floor(DEFAULT_USER_POINTS / PACK_OPEN_COST)}回引けます。
                </p>
              )}
            </div>

            {mode === "register" && (
              <Field
                label="ニックネーム"
                htmlFor={`${id}-name`}
                hint="作ったカードに、撮った人として出ます"
              >
                <Input
                  id={`${id}-name`}
                  autoComplete="nickname"
                  value={name}
                  maxLength={24}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </Field>
            )}
            <Field label="メールアドレス" htmlFor={`${id}-email`}>
              <Input
                id={`${id}-email`}
                type="email"
                autoComplete="email"
                inputMode="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </Field>
            <Field
              label="パスワード"
              htmlFor={`${id}-password`}
              hint={mode === "register" ? "8文字以上" : undefined}
            >
              <div className="relative">
                <Input
                  id={`${id}-password`}
                  type={showPassword ? "text" : "password"}
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                  autoCapitalize="none"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={8}
                  required
                  className="pr-16"
                />
                <button
                  type="button"
                  aria-label={showPassword ? "文字を隠す" : "文字を表示"}
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute inset-y-0 right-0 px-4 font-bold text-ink-2 text-sm hover:text-ink"
                >
                  {showPassword ? "隠す" : "表示"}
                </button>
              </div>
            </Field>

            {error && (
              <p
                role="alert"
                className="rounded-xl bg-red-soft px-3.5 py-2.5 font-bold text-red-deep text-sm"
              >
                {error}
              </p>
            )}

            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={pending}
            >
              {pending
                ? "確認中…"
                : mode === "login"
                  ? "ログイン"
                  : "登録してはじめる"}
            </Button>
          </form>
        </section>
      </div>
    </div>
  );
}
