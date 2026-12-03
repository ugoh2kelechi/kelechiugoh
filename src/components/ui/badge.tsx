import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Badge({
  children,
  className,
  variant = "default",
}: {
  children: ReactNode;
  className?: string;
  variant?: "default" | "outline" | "verified";
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em]",
        variant === "default" && "bg-brand text-white",
        variant === "outline" && "border border-border bg-surface",
        variant === "verified" && "bg-blue-600 text-white",
        className,
      )}
    >
      {children}
    </span>
  );
}
