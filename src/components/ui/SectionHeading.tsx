import { cn } from "@/lib/cn";

type Props = {
  eyebrow?: string;
  title: string;
  intro?: string;
  align?: "left" | "center";
  as?: "h1" | "h2";
  tone?: "dark" | "light";
  className?: string;
};

export function SectionHeading({ eyebrow, title, intro, align = "left", as = "h2", tone = "dark", className }: Props) {
  const Tag = as;
  return (
    <div className={cn(align === "center" && "mx-auto text-center", "max-w-2xl", className)} data-reveal>
      {eyebrow && (
        <p className={cn("eyebrow mb-3", tone === "light" && "text-gold-300")} aria-hidden={false}>
          {eyebrow}
        </p>
      )}
      <Tag
        className={cn(
          "display",
          as === "h1" ? "text-5xl sm:text-6xl lg:text-7xl" : "text-4xl sm:text-5xl",
          tone === "dark" ? "text-olive-950" : "text-cream-50",
        )}
      >
        {title}
      </Tag>
      <span aria-hidden className={cn("reveal-line mt-6", align === "center" && "mx-auto")} data-align={align} />
      {intro && (
        <p
          className={cn(
            "mt-5 text-base leading-relaxed sm:text-lg",
            tone === "dark" ? "text-espresso-700" : "text-cream-100/85",
          )}
        >
          {intro}
        </p>
      )}
    </div>
  );
}
