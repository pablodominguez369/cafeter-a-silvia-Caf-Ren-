import Image from "next/image";
import { cn } from "@/lib/cn";

type Props = {
  eyebrow: string;
  title: string;
  intro?: string;
  image?: string;
  imageAlt?: string;
  children?: React.ReactNode;
  compact?: boolean;
};

/** Editorial header used by inner pages. */
export function PageHero({ eyebrow, title, intro, image, imageAlt = "", children, compact }: Props) {
  if (!image) {
    return (
      <section className={cn("paper border-b border-beige-300/60", compact ? "py-14 lg:py-16" : "py-16 lg:py-24")}>
        <div className="container-site">
          <p className="eyebrow animate-fade-up">{eyebrow}</p>
          <h1 className="display mt-3 max-w-4xl animate-fade-up text-5xl text-olive-950 [animation-delay:100ms] sm:text-6xl lg:text-7xl">
            {title}
          </h1>
          {intro && (
            <p className="mt-6 max-w-2xl animate-fade-up text-lg leading-relaxed text-espresso-700 [animation-delay:200ms]">{intro}</p>
          )}
          {children}
        </div>
      </section>
    );
  }
  return (
    <section className="relative isolate overflow-hidden bg-olive-950 text-cream-50">
      <Image src={image} alt={imageAlt} fill priority sizes="100vw" className="-z-10 animate-slow-zoom object-cover opacity-55" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-olive-950/90 via-olive-950/60 to-olive-950/10" />
      <div className="container-site flex min-h-[26rem] flex-col justify-end py-16 lg:min-h-[32rem] lg:py-20">
        <p className="eyebrow animate-fade-up text-gold-300">{eyebrow}</p>
        <h1 className="display mt-3 max-w-3xl animate-fade-up text-5xl [animation-delay:100ms] sm:text-6xl lg:text-7xl">{title}</h1>
        {intro && <p className="mt-6 max-w-xl animate-fade-up text-lg leading-relaxed text-cream-100/90 [animation-delay:200ms]">{intro}</p>}
        {children}
      </div>
    </section>
  );
}
