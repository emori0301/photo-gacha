import type * as React from "react";
import { CapsuleMark } from "@/components/shell/logo";
import { cn } from "@/lib/utils";

export function EmptyState({
  title,
  children,
  action,
  className,
}: {
  title: React.ReactNode;
  children?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center rounded-2xl bg-card px-6 py-12 text-center",
        className,
      )}
    >
      <CapsuleMark
        className="mb-4 size-11"
        top="var(--color-paper-2)"
        bottom="var(--color-paper)"
      />
      <p className="font-extrabold text-lg">{title}</p>
      {children && (
        <div className="mt-2 max-w-sm text-ink-2 text-sm leading-relaxed">
          {children}
        </div>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function PageTitle({
  title,
  lead,
  action,
}: {
  title: React.ReactNode;
  lead?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 sm:mb-6">
      <div>
        <h1 className="font-extrabold text-2xl leading-tight sm:text-3xl">
          {title}
        </h1>
        {lead && <p className="mt-1 text-ink-2 text-sm">{lead}</p>}
      </div>
      {action}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn("animate-pulse rounded-2xl bg-paper-2", className)}
    />
  );
}
