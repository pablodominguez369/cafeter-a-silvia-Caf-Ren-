"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/Button";
import { onOpenConsentSettings, saveConsent, useConsent } from "./consent";

export function CookieConsent() {
  const t = useTranslations("Consent");
  const consent = useConsent();
  const [forcedOpen, setForcedOpen] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [external, setExternal] = useState(false);

  useEffect(
    () =>
      onOpenConsentSettings(() => {
        setExternal(Boolean(consent?.external));
        setShowDetails(true);
        setForcedOpen(true);
      }),
    [consent],
  );

  const visible = forcedOpen || consent === null;
  if (!visible) return null;

  const decide = (value: boolean) => {
    saveConsent(value);
    setForcedOpen(false);
    setShowDetails(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="consent-title"
      className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-xl rounded-[var(--radius-card)] border border-beige-300 bg-cream-50/95 p-5 shadow-lift backdrop-blur-md sm:bottom-5 sm:p-6"
    >
      <h2 id="consent-title" className="display text-2xl text-olive-950">
        {t("title")}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-espresso-700">{t("body")}</p>

      {showDetails && (
        <div className="mt-4 space-y-3">
          <div className="rounded-xl border border-beige-300 bg-white/70 p-3">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-olive-900">{t("necessaryTitle")}</p>
              <span className="text-xs font-medium text-olive-700">{t("alwaysOn")}</span>
            </div>
            <p className="mt-1 text-xs text-espresso-500">{t("necessaryBody")}</p>
          </div>
          <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-beige-300 bg-white/70 p-3">
            <span>
              <span className="block text-sm font-semibold text-olive-900">{t("externalTitle")}</span>
              <span className="mt-1 block text-xs text-espresso-500">{t("externalBody")}</span>
            </span>
            <input
              type="checkbox"
              className="mt-1 h-5 w-5 accent-olive-700"
              checked={external}
              onChange={(e) => setExternal(e.target.checked)}
            />
          </label>
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-2">
        {showDetails ? (
          <Button size="sm" onClick={() => decide(external)}>
            {t("save")}
          </Button>
        ) : (
          <>
            <Button size="sm" onClick={() => decide(true)}>
              {t("acceptAll")}
            </Button>
            <Button size="sm" variant="secondary" onClick={() => decide(false)}>
              {t("rejectAll")}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setShowDetails(true)}>
              {t("configure")}
            </Button>
          </>
        )}
      </div>
      <Link href="/cookies" className="mt-3 inline-block text-xs text-olive-700 underline underline-offset-2">
        {t("policyLink")}
      </Link>
    </div>
  );
}
