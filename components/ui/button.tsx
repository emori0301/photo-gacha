import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  [
    "inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap rounded-xl font-bold",
    "transition-colors duration-100",
    "disabled:pointer-events-none disabled:bg-paper-2 disabled:text-ink-3 disabled:ring-0",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  ],
  {
    variants: {
      variant: {
        primary: "bg-red text-white hover:bg-red-deep active:bg-red-deep",
        secondary:
          "bg-card text-ink ring-1 ring-ink/20 ring-inset hover:bg-paper-2 active:bg-paper-2",
        /** 暗い背景（めくる画面）の上に置く主ボタン */
        light: "bg-white text-ink hover:bg-paper-2 active:bg-paper-2",
        ghost:
          "text-ink hover:bg-ink/6 active:bg-ink/10 disabled:bg-transparent",
        danger:
          "text-red-deep hover:bg-red-soft active:bg-red-soft disabled:bg-transparent",
      },
      size: {
        sm: "h-9 px-3 text-sm",
        md: "h-11 px-5 text-[15px]",
        lg: "h-13 px-7 text-[17px]",
        icon: "size-11",
        "icon-sm": "size-9",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean };

export function Button({
  className,
  variant,
  size,
  asChild = false,
  type,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      className={cn(buttonVariants({ variant, size }), className)}
      // フォーム内で意図せず submit しないよう既定は button にする
      type={asChild ? undefined : (type ?? "button")}
      {...props}
    />
  );
}

export { buttonVariants };
