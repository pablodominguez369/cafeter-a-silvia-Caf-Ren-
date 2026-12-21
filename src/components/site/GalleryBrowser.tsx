"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import type { GalleryImage } from "@/lib/types";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";

/** Filterable masonry gallery with an accessible lightbox (keyboard + swipe). */
export function GalleryBrowser({ images }: { images: GalleryImage[] }) {
  const t = useTranslations("Gallery");
  const tc = useTranslations("Common");
  const [filter, setFilter] = useState<string>("all");
  const [index, setIndex] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const touchX = useRef<number | null>(null);

  const categories = useMemo(() => Array.from(new Set(images.map((i) => i.category))), [images]);
  const shown = filter === "all" ? images : images.filter((i) => i.category === filter);

  const open = (i: number) => {
    setIndex(i);
    dialogRef.current?.showModal();
  };
  const close = useCallback(() => {
    dialogRef.current?.close();
    setIndex(null);
  }, []);
  const step = useCallback(
    (delta: number) => setIndex((i) => (i === null ? i : (i + delta + shown.length) % shown.length)),
    [shown.length],
  );

  useEffect(() => {
    if (index === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [index, step]);

  const current = index !== null ? shown[index] : null;

  return (
    <>
      {categories.length > 1 && (
        <div role="toolbar" aria-label={t("title")} className="flex flex-wrap gap-2">
          {["all", ...categories].map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={filter === c}
              onClick={() => setFilter(c)}
              className={cn(
                "h-10 rounded-full border px-4 text-sm font-semibold transition-colors",
                filter === c ? "border-olive-800 bg-olive-800 text-cream-50" : "border-beige-300 bg-white text-olive-900 hover:border-olive-600",
              )}
            >
              {c === "all" ? t("all") : t(`categories.${c}`)}
            </button>
          ))}
        </div>
      )}

      <ul className="mt-10 columns-2 gap-3 sm:gap-4 lg:columns-3">
        {shown.map((img, i) => (
          <li
            key={img.id}
            className="mb-3 break-inside-avoid sm:mb-4"
            data-reveal="zoom"
            style={{ ["--reveal-delay" as string]: `${(i % 3) * 70}ms` }}
          >
            <button
              type="button"
              onClick={() => open(i)}
              aria-label={t("open", { alt: img.alt })}
              className="group relative block w-full overflow-hidden rounded-2xl"
            >
              <Image
                src={img.url}
                alt={img.alt}
                width={img.width ?? 1200}
                height={img.height ?? 1600}
                sizes="(min-width: 1024px) 33vw, 50vw"
                className="h-auto w-full transition-transform duration-[1.2s] ease-out group-hover:scale-[1.04]"
              />
              <span className="absolute inset-0 bg-olive-950/0 transition-colors duration-500 group-hover:bg-olive-950/15" />
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogRef}
        onClose={() => setIndex(null)}
        onClick={(e) => e.target === dialogRef.current && close()}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-transparent p-0 backdrop:bg-olive-950/95"
        aria-label={current?.alt}
      >
        {current && (
          <div
            className="flex h-full w-full flex-col items-center justify-center p-4 sm:p-10"
            onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
            onTouchEnd={(e) => {
              if (touchX.current === null) return;
              const dx = e.changedTouches[0].clientX - touchX.current;
              if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
              touchX.current = null;
            }}
          >
            <div className="relative h-full max-h-[82dvh] w-full max-w-5xl">
              <Image key={current.id} src={current.url} alt={current.alt} fill sizes="100vw" className="animate-fade-in object-contain" />
            </div>
            <p className="mt-4 max-w-2xl text-center text-sm text-cream-100/85">
              {current.alt} · <span className="tabular-nums">{t("counter", { current: (index ?? 0) + 1, total: shown.length })}</span>
            </p>
            <button
              type="button"
              onClick={close}
              aria-label={tc("close")}
              className="absolute right-4 top-4 inline-flex h-12 w-12 items-center justify-center rounded-full bg-cream-50/10 text-cream-50 hover:bg-cream-50/20"
            >
              <Icon name="close" size={24} />
            </button>
            {shown.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => step(-1)}
                  aria-label={tc("previous")}
                  className="absolute left-3 top-1/2 inline-flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-cream-50/10 text-cream-50 hover:bg-cream-50/20"
                >
                  <Icon name="arrowLeft" size={22} />
                </button>
                <button
                  type="button"
                  onClick={() => step(1)}
                  aria-label={tc("next")}
                  className="absolute right-3 top-1/2 inline-flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-cream-50/10 text-cream-50 hover:bg-cream-50/20"
                >
                  <Icon name="arrowRight" size={22} />
                </button>
              </>
            )}
          </div>
        )}
      </dialog>
    </>
  );
}
