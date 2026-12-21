import { getTranslations } from "next-intl/server";
import type { OpeningHour } from "@/lib/types";
import { formatTime } from "@/lib/format";
import { cn } from "@/lib/cn";

/** Weekly opening hours. Shows a "pending" message until the owner sets them. */
export async function HoursList({ hours, tone = "dark", className }: { hours: OpeningHour[]; tone?: "dark" | "light"; className?: string }) {
  const t = await getTranslations();
  if (hours.length === 0) {
    return <p className={cn("text-sm", tone === "dark" ? "text-espresso-500" : "text-cream-100/70", className)}>{t("Contact.hoursPending")}</p>;
  }
  const byDay = new Map<number, OpeningHour[]>();
  for (const h of hours) byDay.set(h.weekday, [...(byDay.get(h.weekday) ?? []), h]);

  return (
    <dl className={cn("space-y-1.5 text-sm", className)}>
      {[1, 2, 3, 4, 5, 6, 7].map((day) => {
        const ranges = byDay.get(day);
        return (
          <div key={day} className="flex justify-between gap-6">
            <dt className={tone === "dark" ? "text-espresso-700" : "text-cream-100/80"}>{t(`Days.${day}`)}</dt>
            <dd className={cn("tabular-nums", tone === "dark" ? "text-espresso-900" : "text-cream-50")}>
              {ranges
                ? ranges.map((r) => `${formatTime(r.opens_at)}–${formatTime(r.closes_at)}`).join(" · ")
                : t("Contact.closed")}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
