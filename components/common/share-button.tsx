"use client";

import { Share } from "lucide-react";
import { toast } from "sonner";
import { Button, type ButtonProps } from "@/components/ui/button";
import { sharePack } from "@/lib/client/share";

export function ShareButton({
  pack,
  children = "友だちに送る",
  ...props
}: {
  pack: { id: string; name: string };
} & ButtonProps) {
  return (
    <Button
      variant="secondary"
      {...props}
      onClick={async () => {
        try {
          if ((await sharePack(pack)) === "copied") {
            toast.success("リンクをコピーしました");
          }
        } catch {
          toast.error("リンクをコピーできませんでした");
        }
      }}
    >
      <Share />
      {children}
    </Button>
  );
}
