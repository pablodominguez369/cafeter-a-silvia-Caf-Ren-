"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Icon } from "@/components/ui/Icon";
import { toIntlLocale } from "@/lib/format";
import { cn } from "@/lib/cn";

type Props = {
  value: string | null;
  onChange: (date: string) => void;
  today: string; // YYYY-MM-DD (Madrid)
  maxDate: string;
  openWeekdays: number[]; // ISO 1..7
  closedDates: string[];
};

const pad = (n: number) => String(n).padStart(2, "0");
const iso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;

/** Accessible month calendar that only enables bookable days. */
export function DateCalendar({ value, onChange, today, maxDate, openWeekdays, closedDates }: Props) {
  const locale = useLocale();
  const tc = useTranslations("Common");
  const [ty, tm] = today.split("-").map(Number);
  const [view, setView] = useState({ y: ty, m: tm - 1 });
  const closed = useMemo(() => new Set(closedDates), [closedDates]);

  const weekdayNames = useMemo(() => {
    const fmt = new Intl.DateTimeFormat(toIntlLocale(locale), { weekday: "short", timeZone: "UTC" });
    // 2024-01-01 is a Monday
    return Array.from({ length: 7 }, (_, i) => fmt.format(new Date(Date.UTC(2024, 0, 1 + i))));
  }, [locale]);

  const rawMonthLabel = new Intl.DateTimeFormat(toIntlLocale(locale), { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(view.y, view.m, 15)),
  );
  // Capitalise only the first letter ("Diciembre de 2026", not "Diciembre De 2026").
  const monthLabel = rawMonthLabel.charAt(0).toLocaleUpperCase(locale) + rawMonthLabel.slice(1);

  const first = new Date(Date.UTC(view.y, view.m, 1));
  const offset = (first.getUTCDay() + 6) % 7; // Monday-based
  const daysInMonth = new Date(Date.UTC(view.y, view.m + 1, 0)).getUTCDate();

  const canPrev = view.y > ty || (view.y === ty && view.m > tm - 1);
  const [my, mm] = maxDate.split("-").map(Number);
  const canNext = view.y < my || (view.y === my && view.m < mm - 1);

  const move = (delta: number) =>
    setView(({ y, m }) => {
      const d = new Date(Date.UTC(y, m + delta, 1));
      return { y: d.getUTCFullYear(), m: d.getUTCMonth() };
    });

  return (
    <div className="rounded-[var(--radius-card)] border border-beige-300 bg-white p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => move(-1)}
          disabled={!canPrev}
          aria-label={tc("previous")}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full text-olive-800 hover:bg-olive-800/5 disabled:opacity-30"
        >
          <Icon name="arrowLeft" size={18} />
        </button>
        <p className="display text-2xl text-olive-950" aria-live="polite">
          {monthLabel}
        </p>
        <button
          type="button"
          onClick={() => move(1)}
          disabled={!canNext}
          aria-label={tc("next")}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full text-olive-800 hover:bg-olive-800/5 disabled:opacity-30"
        >
          <Icon name="arrowRight" size={18} />
        </button>
      </div>
      <div role="grid" className="grid grid-cols-7 gap-1 text-center">
        {weekdayNames.map((w) => (
          <div key={w} role="columnheader" className="pb-2 text-[0.6875rem] font-semibold uppercase tracking-wider text-espresso-500">
            {w}
          </div>
        ))}
        {Array.from({ length: offset }, (_, i) => (
          <div key={`e${i}`} />
        ))}
        {Array.from({ length: daysInMonth }, (_, i) => {
          const day = i + 1;
          const date = iso(view.y, view.m, day);
          const isoWeekday = ((offset + i) % 7) + 1;
          const disabled = date < today || date > maxDate || !openWeekdays.includes(isoWeekday) || closed.has(date);
          const selected = value === date;
          return (
            <button
              key={date}
              type="button"
              role="gridcell"
              disabled={disabled}
              aria-selected={selected}
              aria-label={new Intl.DateTimeFormat(toIntlLocale(locale), { dateStyle: "full", timeZone: "UTC" }).format(
                new Date(Date.UTC(view.y, view.m, day, 12)),
              )}
              onClick={() => onChange(date)}
              className={cn(
                "aspect-square rounded-full text-sm tabular-nums transition-colors",
                disabled && "cursor-not-allowed text-espresso-500/35 line-through decoration-beige-300",
                !disabled && !selected && "font-semibold text-olive-950 hover:bg-olive-100",
                selected && "bg-olive-800 font-semibold text-cream-50",
                date === today && !selected && "ring-1 ring-gold-400",
              )}
            >
              {day}
            </button>
          );
        })}
      </div>
    </div>
  );
}
