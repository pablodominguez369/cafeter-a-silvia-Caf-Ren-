"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { saveConsent, useConsent } from "./consent";

/**
 * Google Maps iframe loaded ONLY after the visitor consents to external content.
 * Until then, a placeholder with a direct link is shown (no third-party request).
 */
export function MapEmbed({ src, directions, title }: { src: string | null; directions: string | null; title: string }) {
  const t = useTranslations("Contact");
  const consent = useConsent();

  if (!src) {
    return (
      <div className="flex h-full min-h-72 flex-col items-center justify-center gap-3 rounded-[var(--radius-card)] border border-dashed border-beige-400 bg-cream-100 p-8 text-center">
        <Icon name="pin" size={28} className="text-gold-500" />
        <p className="max-w-xs text-sm text-espresso-700">{t("mapPending")}</p>
      </div>
    );
  }

  if (consent?.external) {
    return (
      <iframe
        title={title}
        src={src}
        className="h-full min-h-72 w-full rounded-[var(--radius-card)] border-0 grayscale-[35%] sepia-[15%]"
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        allowFullScreen
      />
    );
  }

  return (
    <div className="flex h-full min-h-72 flex-col items-center justify-center gap-4 rounded-[var(--radius-card)] bg-[linear-gradient(135deg,var(--color-olive-100),var(--color-cream-200))] p-8 text-center">
      <Icon name="pin" size={32} className="text-olive-700" />
      <div>
        <p className="display text-2xl text-olive-950">{t("mapConsentTitle")}</p>
        <p className="mx-auto mt-2 max-w-sm text-sm text-espresso-700">{t("mapConsentBody")}</p>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <Button size="sm" onClick={() => saveConsent(true)}>
          {t("mapConsentButton")}
        </Button>
        {directions && (
          <a
            href={directions}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[0.8125rem] font-semibold text-olive-800 hover:bg-olive-800/5"
          >
            {t("mapOpen")} <Icon name="external" size={14} />
          </a>
        )}
      </div>
    </div>
  );
}
