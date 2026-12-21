import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "light" | "gold" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold tracking-wide transition-all duration-300 ease-out disabled:opacity-50 disabled:pointer-events-none select-none whitespace-nowrap";

const variants: Record<ButtonVariant, string> = {
  primary:
    "btn-shine bg-olive-800 text-cream-50 hover:bg-olive-900 shadow-[0_8px_24px_-12px_rgb(42_49_34/0.6)] hover:-translate-y-0.5",
  secondary: "border border-olive-800/30 text-olive-900 hover:border-olive-800 hover:bg-olive-800/5",
  ghost: "text-olive-800 hover:bg-olive-800/5",
  light: "btn-shine bg-cream-50 text-olive-900 hover:bg-white hover:-translate-y-0.5 shadow-soft",
  gold: "btn-shine bg-gold-400 text-olive-950 hover:bg-gold-300 hover:-translate-y-0.5",
  danger: "bg-danger-600 text-white hover:brightness-110",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-9 px-4 text-[0.8125rem]",
  md: "h-11 px-6 text-sm",
  lg: "h-13 px-8 text-[0.95rem]",
};

export function buttonClass(variant: ButtonVariant = "primary", size: ButtonSize = "md", extra?: string) {
  return cn(base, variants[variant], sizes[size], extra);
}
