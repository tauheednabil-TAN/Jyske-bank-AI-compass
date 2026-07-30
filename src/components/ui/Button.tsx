import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "../../lib/cn";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md";

const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-navy text-white border-navy hover:bg-navy-dark disabled:bg-navy/40 disabled:border-navy/40",
  secondary:
    "bg-surface text-ink border-line-strong hover:bg-canvas disabled:text-ink-subtle",
  ghost:
    "bg-transparent text-ink-muted border-transparent hover:bg-navy-tint hover:text-navy",
  danger:
    "bg-surface text-risk-high border-risk-high/40 hover:bg-risk-high-tint",
};

const SIZES: Record<Size, string> = {
  sm: "h-8 px-3 text-xs",
  md: "h-9 px-4 text-sm",
};

export function Button({
  children,
  variant = "secondary",
  size = "md",
  className,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  variant?: Variant;
  size?: Size;
}) {
  return (
    <button
      type="button"
      {...rest}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-md border font-medium",
        "transition-colors duration-150 disabled:cursor-not-allowed",
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
    >
      {children}
    </button>
  );
}
