"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { cancelReservation, getAvailableSlots, modifyReservation } from "@/actions/booking";
import type { PublicBookingInfo } from "@/lib/data/booking-info";
import type { PublicReservation } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { addDays, formatDate } from "@/lib/format";
import { cn } from "@/lib/cn";
import { DateCalendar } from "./DateCalendar";

type Slot = { time: string; available: boolean };
type Mode = "view" | "modify" | "confirmCancel";

const statusTone: Record<PublicReservation["status"], string> = {
  pending: "bg-warning-600/10 text-warning-600",
  confirmed: "bg-success-600/10 text-success-600",
  rejected: "bg-danger-600/10 text-danger-600",
  cancelled: "bg-espresso-500/10 text-espresso-700",
};

export function ManageReservation({
  token,
  initial,
  canChange: initialCanChange,
  info,
  today,
}: {
  token: string;
  initial: PublicReservation;
  canChange: boolean;
  info: PublicBookingInfo;
  today: string;
}) {
  const t = useTranslations("Manage");
  const tr = useTranslations("Reservations");
  const locale = useLocale();

  const [reservation, setReservation] = useState(initial);
  const [canChange, setCanChange] = useState(initialCanChange);
  const [mode, setMode] = useState<Mode>("view");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Modification state
  const [date, setDate] = useState<string>(initial.date);
  const [party, setParty] = useState<number>(initial.party_size);
  const [time, setTime] = useState<string | null>(initial.start_time.slice(0, 5));
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [loadingSlots, startSlots] = useTransition();

  const maxParty = info.max_party_size ?? Math.max(12, initial.party_size);
  const partyOptions = useMemo(
    () => Array.from({ length: maxParty - info.min_party_size + 1 }, (_, i) => info.min_party_size + i),
    [maxParty, info.min_party_size],
  );
  const currentTime = reservation.start_time.slice(0, 5);

  useEffect(() => {
    if (mode !== "modify") return;
    startSlots(async () => {
      const res = await getAvailableSlots({ date, party });
      if (!res.ok) {
        setSlots([]);
        setError(tr(`errors.${res.error === "validation" ? "generic" : res.error}`));
        return;
      }
      setError(null);
      // The customer's own booking still occupies its seats in this count, so its
      // current slot stays selectable; the server re-checks capacity excluding it.
      const isOwnDay = date === reservation.date;
      setSlots(res.slots.map((s) => (isOwnDay && s.time === currentTime ? { ...s, available: true } : s)));
    });
  }, [mode, date, party, reservation.date, currentTime, tr]);

  const fail = (code: string) => {
    setError(tr(`errors.${code === "validation" ? "generic" : code}`));
    if (code === "too_late" || code === "already_cancelled") setCanChange(false);
  };

  const doCancel = () => {
    setError(null);
    startTransition(async () => {
      const res = await cancelReservation(token);
      if (!res.ok) return fail(res.error);
      setReservation(res.reservation);
      setCanChange(false);
      setMode("view");
      setNotice(res.emailSent ? `${t("cancelled")} ${t("emailSent")}` : t("cancelled"));
    });
  };

  const doModify = () => {
    if (!time) return;
    setError(null);
    startTransition(async () => {
      const res = await modifyReservation({ token, date, time, party, locale });
      if (!res.ok) return fail(res.error);
      setReservation(res.reservation);
      setMode("view");
      const base = res.reservation.status === "pending" ? t("modifiedPending") : t("modified");
      setNotice(res.emailSent ? `${base} ${t("emailSent")}` : base);
    });
  };

  const unchanged = date === reservation.date && time === currentTime && party === reservation.party_size;
  const cutoffHours = Math.round(info.cancellation_cutoff_minutes / 60);

  return (
    <div className="space-y-6">
      {notice && (
        <p role="status" className="rounded-xl border border-success-600/30 bg-success-600/5 px-4 py-3 text-sm text-success-600">
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-xl border border-danger-600/30 bg-danger-600/5 px-4 py-3 text-sm text-danger-600">
          {error}
        </p>
      )}

      <div className="rounded-[2rem] border border-beige-300 bg-white p-6 shadow-soft sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-2xl text-olive-950">{t("details")}</h2>
          <span className={cn("rounded-full px-3 py-1 text-xs font-semibold", statusTone[reservation.status])}>
            {tr(`status.${reservation.status}`)}
          </span>
        </div>
        <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
          <Item label={t("code")} value={<span className="font-mono tracking-wider">{reservation.code}</span>} />
          <Item label={t("name")} value={reservation.customer_name} />
          <Item label={t("date")} value={formatDate(reservation.date, locale, { dateStyle: "full" })} />
          <Item label={t("time")} value={currentTime} />
          <Item label={t("party")} value={tr("form.partyOption", { count: reservation.party_size })} />
        </dl>

        {mode === "view" && (canChange || reservation.status === "pending" || reservation.status === "confirmed") && (
          <div className="mt-8 border-t border-beige-300 pt-6">
            {canChange ? (
              <>
                <div className="flex flex-wrap gap-3">
                  <Button
                    onClick={() => {
                      setNotice(null);
                      setDate(reservation.date);
                      setParty(reservation.party_size);
                      setTime(currentTime);
                      setMode("modify");
                    }}
                  >
                    <Icon name="calendar" size={16} /> {t("modify")}
                  </Button>
                  <Button variant="ghost" onClick={() => (setNotice(null), setMode("confirmCancel"))}>
                    {t("cancel")}
                  </Button>
                </div>
                {cutoffHours > 0 && <p className="field-hint mt-3">{t("cutoff", { hours: cutoffHours })}</p>}
              </>
            ) : (
              reservation.status !== "cancelled" && reservation.status !== "rejected" && (
                <p className="text-sm text-espresso-700">{t("cannotChange")}</p>
              )
            )}
          </div>
        )}

        {mode === "confirmCancel" && (
          <div className="mt-8 rounded-2xl border border-danger-600/30 bg-danger-600/5 p-5">
            <p className="text-sm text-espresso-900">{t("cancelConfirm")}</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Button variant="danger" disabled={pending} onClick={doCancel}>
                {t("cancelYes")}
              </Button>
              <Button variant="ghost" disabled={pending} onClick={() => setMode("view")}>
                {t("cancelNo")}
              </Button>
            </div>
          </div>
        )}

        {mode === "modify" && (
          <div className="mt-8 grid gap-8 border-t border-beige-300 pt-6 lg:grid-cols-[1.1fr_1fr]">
            <div>
              <p className="field-label">{tr("form.date")}</p>
              <DateCalendar
                value={date}
                onChange={(d) => {
                  setDate(d);
                  setTime(null);
                }}
                today={today}
                maxDate={addDays(today, info.max_advance_days)}
                openWeekdays={info.open_weekdays}
                closedDates={info.closed_dates}
              />
            </div>
            <div className="flex flex-col">
              <label htmlFor="m-party" className="field-label">
                {tr("form.party")}
              </label>
              <select
                id="m-party"
                className="field-input"
                value={party}
                onChange={(e) => {
                  setParty(Number(e.target.value));
                  setTime(null);
                }}
              >
                {partyOptions.map((n) => (
                  <option key={n} value={n}>
                    {tr("form.partyOption", { count: n })}
                  </option>
                ))}
              </select>

              <p className="field-label mt-6">{tr("form.time")}</p>
              <div aria-live="polite" className="min-h-24">
                {loadingSlots && <p className="text-sm text-espresso-500">{tr("form.loadingSlots")}</p>}
                {!loadingSlots && slots && !slots.some((s) => s.available) && (
                  <p className="text-sm text-espresso-700">{tr("form.noSlots", { count: party })}</p>
                )}
                {!loadingSlots && slots && slots.some((s) => s.available) && (
                  <div role="radiogroup" aria-label={tr("form.time")} className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                    {slots.map((s) => (
                      <button
                        key={s.time}
                        type="button"
                        role="radio"
                        aria-checked={time === s.time}
                        disabled={!s.available}
                        onClick={() => setTime(s.time)}
                        className={cn(
                          "h-11 rounded-xl border text-sm font-semibold tabular-nums transition-all",
                          !s.available && "cursor-not-allowed border-beige-300/50 text-espresso-500/35 line-through",
                          s.available && time !== s.time && "border-beige-300 text-olive-900 hover:border-olive-600",
                          time === s.time && "border-olive-800 bg-olive-800 text-cream-50",
                        )}
                      >
                        {s.time}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-auto flex flex-wrap gap-3 pt-8">
                <Button disabled={pending || !time || unchanged} onClick={doModify}>
                  {t("save")}
                </Button>
                <Button variant="ghost" disabled={pending} onClick={() => (setError(null), setMode("view"))}>
                  {tr("form.back")}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Item({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-espresso-500">{label}</dt>
      <dd className="mt-0.5 font-semibold text-olive-900">{value}</dd>
    </div>
  );
}
