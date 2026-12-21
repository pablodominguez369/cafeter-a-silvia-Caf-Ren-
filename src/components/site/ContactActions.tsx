import { getTranslations } from "next-intl/server";
import type { BusinessInfo } from "@/lib/types";
import { directionsHref, telHref, whatsappHref } from "@/lib/contact";
import { Icon } from "@/components/ui/Icon";
import { buttonClass } from "@/components/ui/button-styles";

/** Call / WhatsApp / Directions / Instagram buttons; each appears only when its data exists. */
export async function ContactActions({ business, className }: { business: BusinessInfo; className?: string }) {
  const t = await getTranslations("Common");
  const directions = directionsHref(business);
  const actions = [
    business.phone && { href: telHref(business.phone), label: t("call"), icon: "phone" as const, external: false },
    business.whatsapp && { href: whatsappHref(business.whatsapp), label: t("whatsapp"), icon: "whatsapp" as const, external: true },
    directions && { href: directions, label: t("directions"), icon: "route" as const, external: true },
    business.instagram_url && { href: business.instagram_url, label: t("instagram"), icon: "instagram" as const, external: true },
  ].filter(Boolean) as { href: string; label: string; icon: "phone" | "whatsapp" | "route" | "instagram"; external: boolean }[];

  if (actions.length === 0) return null;
  return (
    <div className={className}>
      <div className="flex flex-wrap gap-2">
        {actions.map((a) => (
          <a
            key={a.label}
            href={a.href}
            {...(a.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className={buttonClass("secondary", "sm")}
          >
            <Icon name={a.icon} size={16} />
            {a.label}
          </a>
        ))}
      </div>
    </div>
  );
}
