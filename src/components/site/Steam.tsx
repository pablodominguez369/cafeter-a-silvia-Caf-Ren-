import { cn } from "@/lib/cn";

/** Decorative wisps of steam (pure SVG + CSS, hidden from assistive tech). */
export function Steam({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 48 40"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      className={cn("pointer-events-none overflow-visible", className)}
    >
      <path className="steam-wisp" d="M14 38c-4-5 4-9 0-15s4-10 0-15" />
      <path className="steam-wisp" d="M24 38c-4-5 4-9 0-15s4-10 0-15" />
      <path className="steam-wisp" d="M34 38c-4-5 4-9 0-15s4-10 0-15" />
    </svg>
  );
}
