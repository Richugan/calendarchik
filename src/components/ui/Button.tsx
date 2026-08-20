import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

const VARIANTS: Record<Variant, string> = {
  primary:
    "silver-sheen text-ink-0 font-semibold shadow-[0_1px_0_rgba(255,255,255,0.45)_inset,0_8px_24px_-12px_rgba(255,255,255,0.5)] hover:brightness-105 active:brightness-95",
  secondary:
    "bg-ink-3 text-silver-100 border border-line-strong hover:bg-ink-4 hover:border-silver-600",
  ghost: "text-silver-300 hover:text-silver-50 hover:bg-ink-3",
  danger: "bg-danger/12 text-danger border border-danger/35 hover:bg-danger/20",
};

const SIZES: Record<Size, string> = {
  sm: "h-8 px-3 text-[13px] rounded-lg",
  md: "h-10 px-4 text-sm rounded-xl",
  lg: "h-12 px-5 text-[15px] rounded-xl",
};

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
};

export function Button({
  variant = "secondary",
  size = "md",
  className,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-2 whitespace-nowrap transition select-none",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-silver-300",
        "disabled:opacity-45 disabled:pointer-events-none",
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...props}
    />
  );
}
