"use client";

import { UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent } from "@/components/ui/dialog";
import { rememberVisitor } from "@/lib/client/visitor";
import { trpc } from "@/lib/trpc/client";
import { cn } from "@/lib/utils";
import { AddPhotoIcon, AlbumIcon, MachineIcon, PointIcon } from "./icons";
import { InstallBanner } from "./install-banner";
import { Logo } from "./logo";
import { PointsPill } from "./points-pill";

const NAV = [
  { href: "/", label: "ガチャ", icon: MachineIcon },
  { href: "/collection", label: "図鑑", icon: AlbumIcon },
  { href: "/studio", label: "つくる", icon: AddPhotoIcon },
  { href: "/earn", label: "ポイント", icon: PointIcon },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data: me } = trpc.user.me.useQuery();

  // 次にログイン画面を開いたときは、登録ではなくログインから見せる
  useEffect(() => rememberVisitor(), []);

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-line border-b bg-card pt-[env(safe-area-inset-top)]">
        {/* 左右は px-safe にしない。横向きのノッチは画面の高さの中ほどにあってヘッダーには掛からず、広げると上のナビが折り返す */}
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4 md:h-16">
          <Link href="/" aria-label="PhotoGacha ホーム" className="shrink-0">
            <Logo />
          </Link>

          <nav aria-label="メイン" className="ml-6 hidden h-full md:block">
            <ul className="flex h-full items-center">
              {NAV.map((item) => {
                const active = isActive(pathname, item.href);
                return (
                  <li key={item.href} className="h-full">
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex h-full items-center border-b-[3px] px-4 pt-[3px] text-[15px] transition-colors",
                        active
                          ? "border-red font-bold text-ink"
                          : "border-transparent text-ink-2 hover:text-ink",
                      )}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="-mr-2 ml-auto flex items-center">
            <Link
              href="/earn"
              aria-label={`所持ポイント ${me?.points ?? "—"}pt（ポイントをためる）`}
            >
              <PointsPill points={me?.points} bonus={me?.dailyBonusAvailable} />
            </Link>
            <AccountMenu name={me?.name} email={me?.email} />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-safe pt-3 pb-[calc(6rem+env(safe-area-inset-bottom))] md:pt-8 md:pb-16">
        {children}
        <InstallBanner />
      </main>

      <nav
        aria-label="メイン"
        className="fixed inset-x-0 bottom-0 z-40 border-line border-t bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <ul className="grid grid-cols-4">
          {NAV.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-16 flex-col items-center justify-center gap-0.5 text-[11px]",
                    active ? "font-bold text-red" : "text-ink-2",
                  )}
                >
                  <item.icon />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

/** ログアウトは押し間違えやすいので、ヘッダーに直接は置かずにここへ入れる */
function AccountMenu({
  name,
  email,
}: {
  name: string | undefined;
  email: string | null | undefined;
}) {
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        aria-label="アカウント"
        title="アカウント"
        onClick={() => setOpen(true)}
      >
        <UserRound className="size-5 text-ink-2" />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title={name ?? "アカウント"} className="max-w-sm">
          <DialogBody className="pt-1">
            <p className="text-ink-2 text-sm [overflow-wrap:anywhere]">
              {email}
            </p>
            <p className="mt-3 text-sm">
              この名前は、作ったカードに「撮った人」として出ます。
            </p>
            <Button
              variant="secondary"
              className="mt-5 w-full"
              disabled={signingOut}
              onClick={() => {
                setSigningOut(true);
                void signOut({ callbackUrl: "/" });
              }}
            >
              ログアウト
            </Button>
          </DialogBody>
        </DialogContent>
      </Dialog>
    </>
  );
}
