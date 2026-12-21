"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { createReservation, getAvailableSlots, type CreateReservationResult } from "@/actions/booking";
import type { PublicBookingInfo } from "@/lib/data/booking-info";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { addDays, formatDate } from "@/lib/format";
import { cn } from "@/lib/cn";
import { DateCalendar } from "./DateCalendar";

type Slot = { time: string; available: boolean };
type Success = Extract<CreateReservationResult, { ok: true }>;

const newKey = () => crypto.randomUUID();

/** Times for the design-only preview, computed from the configured shifts (Madrid time). */
function previewSlots(info: PublicBookingInfo, date: string): Slot[] {
  const [y, m, d] = date.split("-").map(Number);
  const weekday = ((new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7) + 1;
  const now = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Madrid", dateStyle: "short", timeStyle: "short" }).format(new Date());
  const [today, nowTime] = now.split(" ");
  const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  const earliest = date === today ? toMin(nowTime) + info.min_advance_minutes : -1;
  const slots: Slot[] = [];
  for (const s of info.preview?.shifts ?? []) {
    if (s.weekday !== weekday) continue;
    for (let t = toMin(s.starts_at); t <= toMin(s.last_arrival_at); t += s.interval_minutes) {
      const time = `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
      slots.push({ time, available: t >= earliest });
    }
  }
  return slots;
}

export function BookingForm({ info, today }: { info: PublicBookingInfo; today: string }) {
  const t = useTranslations("Reservations");
  const locale = useLocale();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [date, setDate] = useState<string | null>(null);
  const [party, setParty] = useState<number>(Math.max(2, info.min_party_size));
  const [time, setTime] = useState<string | null>(null);
  const [fetchedSlots, setSlots] = useState<Slot[] | null>(null);
  const [slotsError, setSlotsError] = useState<string | null>(null);
  const [loadingSlots, startSlots] = useTransition();

  const [fields, setFields] = useState({ name: "", email: "", phone: "", notes: "", website: "" });
  const [privacy, setPrivacy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, startSubmit] = useTransition();
  const [success, setSuccess] = useState<Success | null>(null);
  const [previewDone, setPreviewDone] = useState(false);
  const isPreview = Boolean(info.preview);

  // One idempotency key per intended booking: retries after network errors reuse it.
  const idempotencyKey = useRef<string>("");
  const startedAt = useRef<number>(0);
  useEffect(() => {
    idempotencyKey.current = newKey();
    startedAt.current = Date.now();
  }, []);

  const maxParty = info.max_party_size ?? 12;
  const partyOptions = useMemo(
    () => Array.from({ length: maxParty - info.min_party_size + 1 }, (_, i) => info.min_party_size + i),
    [maxParty, info.min_party_size],
  );
  const maxDate = addDays(today, info.max_advance_days);

  const [reloadKey, setReloadKey] = useState(0);
  const selectDate = (value: string) => {
    setDate(value);
    setTime(null);
    setSlotsError(null);
  };
  const selectParty = (value: number) => {
    setParty(value);
    setTime(null);
    setSlotsError(null);
  };

  // Load slots whenever date or party size changes (or availability must be refreshed).
  useEffect(() => {
    if (!date) return;
    if (info.preview) return; // preview times are computed during render
    startSlots(async () => {
      const res = await getAvailableSlots({ date, party });
      if (res.ok) setSlots(res.slots);
      else {
        setSlots([]);
        setSlotsError(t(`errors.${res.error === "validation" ? "generic" : res.error}`));
      }
    });
  }, [date, party, reloadKey, t, info]);

  // Changing the booking details means a new intent => new idempotency key.
  useEffect(() => {
    idempotencyKey.current = newKey();
  }, [date, time, party]);

  const slots = info.preview && date ? previewSlots(info, date) : fetchedSlots;

  const validateDetails = () => {
    const e: Record<string, string> = {};
    if (fields.name.trim().length < 2) e.name = t("errors.invalidName");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(fields.email.trim())) e.email = t("errors.invalidEmail");
    const digits = fields.phone.replace(/\D/g, "");
    if (digits.length < 6 || digits.length > 15) e.phone = t("errors.invalidPhone");
    if (!privacy) e.privacy = t("errors.privacy");
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = (ev: React.FormEvent) => {
    ev.preventDefault();
    setFormError(null);
    if (!date || !time || !validateDetails()) return;
    if (isPreview) {
      // Design-only preview: nothing is stored or sent.
      setPreviewDone(true);
      setStep(3);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    startSubmit(async () => {
      try {
        const res = await createReservation({
          date,
          time,
          party,
          ...fields,
          privacy,
          locale,
          idempotencyKey: idempotencyKey.current,
          startedAt: startedAt.current,
        });
        if (res.ok) {
          setSuccess(res);
          setStep(3);
          window.scrollTo({ top: 0, behavior: "smooth" });
          return;
        }
        if (res.error === "validation" && res.fields) {
          const mapped: Record<string, string> = {};
          for (const [k, v] of Object.entries(res.fields)) {
            mapped[k] = t.has(`errors.${v}`) ? t(`errors.${v}`) : t("errors.generic");
          }
          setErrors(mapped);
          return;
        }
        setFormError(t(`errors.${res.error === "validation" ? "generic" : res.error}`));
        if (res.error === "full" || res.error === "too_soon" || res.error === "blocked") {
          // Availability changed: go back and refresh the times.
          setStep(1);
          setTime(null);
          setSlots(null);
          setReloadKey((k) => k + 1);
        }
      } catch {
        // Network error: the same idempotency key is kept, so retrying is safe.
        setFormError(t("errors.generic"));
      }
    });
  };

  const summary =
    date && time ? t("form.summary", { date: formatDate(date, locale, { dateStyle: "full" }), time, count: party }) : null;

  // ---------------------------------------------------------- PREVIEW RESULT
  if (step === 3 && previewDone) {
    return (
      <div className="rounded-[2rem] border border-beige-300 bg-white p-8 text-center shadow-soft sm:p-12" role="status" aria-live="polite">
        <span className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-full bg-olive-100 text-olive-800">
          <Icon name="check" size={30} />
        </span>
        <h2 className="display mt-6 text-4xl text-olive-950 sm:text-5xl">{t("preview.title")}</h2>
        {summary && <p className="mt-4 font-semibold text-olive-900">{summary}</p>}
        <p className="mx-auto mt-4 max-w-md text-espresso-700">{t("preview.body")}</p>
        <button
          type="button"
          onClick={() => {
            setPreviewDone(false);
            setStep(1);
            setTime(null);
          }}
          className="mt-8 text-sm font-semibold text-olive-800 underline underline-offset-4"
        >
          {t("preview.again")}
        </button>
      </div>
    );
  }

  // ------------------------------------------------------------------ SUCCESS
  if (step === 3 && success) {
    const r = success.reservation;
    const confirmed = r.status === "confirmed";
    return (
      <div className="rounded-[2rem] border border-beige-300 bg-white p-8 text-center shadow-soft sm:p-12" role="status" aria-live="polite">
        <span className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-full bg-olive-100 text-olive-800">
          <Icon name="check" size={30} />
        </span>
        <h2 className="display mt-6 text-4xl text-olive-950 sm:text-5xl">
          {success.replayed ? t("success.replayedTitle") : confirmed ? t("success.confirmedTitle") : t("success.pendingTitle")}
        </h2>
        <p className="mx-auto mt-4 max-w-md text-espresso-700">
          {success.replayed
            ? t("success.replayedBody")
            : confirmed
              ? t("success.confirmedBody")
              : t("success.pendingBody")}
        </p>
        {!success.replayed && (
          <p className={cn("mx-auto mt-2 max-w-md text-sm", success.emailSent ? "text-espresso-700" : "font-semibold text-warning-600")}>
            {success.emailSent ? t("success.emailSent", { email: r.customer_email }) : t("success.emailNotSent")}
          </p>
        )}
        <dl className="mx-auto mt-8 grid max-w-md gap-3 rounded-2xl bg-cream-100 p-5 text-left text-sm sm:grid-cols-2">
          <div>
            <dt className="text-espresso-500">{t("success.code")}</dt>
            <dd className="mt-0.5 font-mono text-lg font-semibold tracking-wider text-olive-900">{r.code}</dd>
          </div>
          <div>
            <dt className="text-espresso-500">{t(`status.${r.status}`)}</dt>
            <dd className="mt-0.5 font-semibold text-olive-900">
              {formatDate(r.date, locale, { dateStyle: "medium" })} · {r.start_time} · {t("form.partyOption", { count: r.party_size })}
            </dd>
          </div>
        </dl>
        {success.manageUrl && (
          <a href={success.manageUrl} className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-olive-800 underline underline-offset-4">
            {t("success.manage")} <Icon name="arrowRight" size={14} />
          </a>
        )}
        {success.emailSent && <p className="mx-auto mt-4 max-w-sm text-xs text-espresso-500">{t("success.emailNote")}</p>}
      </div>
    );
  }

  return (
    <div className="rounded-[2rem] border border-beige-300 bg-white shadow-soft">
      {/* Steps */}
      <ol className="flex border-b border-beige-300 text-xs font-semibold uppercase tracking-[0.14em]">
        {[t("steps.when"), t("steps.details"), t("steps.done")].map((label, i) => (
          <li
            key={label}
            aria-current={step === i + 1 ? "step" : undefined}
            className={cn(
              "flex flex-1 items-center justify-center gap-2 px-2 py-4",
              step === i + 1 ? "text-olive-900" : "text-espresso-500/60",
              i > 0 && "border-l border-beige-300",
            )}
          >
            <span
              className={cn(
                "inline-flex h-6 w-6 items-center justify-center rounded-full text-[0.6875rem]",
                step > i + 1 ? "bg-olive-700 text-cream-50" : step === i + 1 ? "bg-olive-900 text-cream-50" : "bg-cream-200",
              )}
            >
              {step > i + 1 ? <Icon name="check" size={12} /> : i + 1}
            </span>
            <span className="hidden sm:inline">{label}</span>
          </li>
        ))}
      </ol>

      {isPreview && (
        <p className="mx-6 mt-6 rounded-xl border border-gold-400/50 bg-gold-400/10 px-4 py-3 text-sm text-espresso-700 sm:mx-8">
          {t("preview.notice")}
        </p>
      )}

      {formError && (
        <p role="alert" className="mx-6 mt-6 rounded-xl border border-danger-600/30 bg-danger-600/5 px-4 py-3 text-sm text-danger-600 sm:mx-8">
          {formError}
        </p>
      )}

      {step === 1 && (
        <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <p className="field-label">{t("form.date")}</p>
            <DateCalendar
              value={date}
              onChange={selectDate}
              today={today}
              maxDate={maxDate}
              openWeekdays={info.open_weekdays}
              closedDates={info.closed_dates}
            />
          </div>
          <div className="flex flex-col">
            <label htmlFor="party" className="field-label">
              {t("form.party")}
            </label>
            <select id="party" className="field-input" value={party} onChange={(e) => selectParty(Number(e.target.value))}>
              {partyOptions.map((n) => (
                <option key={n} value={n}>
                  {t("form.partyOption", { count: n })}
                </option>
              ))}
            </select>
            <p className="field-hint">{t("groupsNote")}</p>

            <p className="field-label mt-6">{t("form.time")}</p>
            <div aria-live="polite" className="min-h-28">
              {!date && <p className="text-sm text-espresso-500">{t("form.chooseDate")}</p>}
              {date && loadingSlots && <p className="text-sm text-espresso-500">{t("form.loadingSlots")}</p>}
              {date && !loadingSlots && slotsError && <p className="text-sm text-danger-600">{slotsError}</p>}
              {date && !loadingSlots && !slotsError && slots && slots.filter((s) => s.available).length === 0 && (
                <p className="text-sm text-espresso-700">{t("form.noSlots", { count: party })}</p>
              )}
              {date && !loadingSlots && slots && slots.some((s) => s.available) && (
                <div role="radiogroup" aria-label={t("form.time")} className="grid grid-cols-3 gap-2 sm:grid-cols-4">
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

            <div className="mt-auto pt-8">
              {summary && <p className="mb-4 text-sm font-semibold text-olive-900">{summary}</p>}
              <Button size="lg" className="w-full" disabled={!date || !time} onClick={() => setStep(2)}>
                {t("form.continue")} <Icon name="arrowRight" size={16} />
              </Button>
            </div>
          </div>
        </div>
      )}

      {step === 2 && (
        <form onSubmit={submit} noValidate className="p-6 sm:p-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-cream-100 px-5 py-4">
            <p className="text-sm font-semibold text-olive-900">{summary}</p>
            <button type="button" onClick={() => setStep(1)} className="text-sm font-semibold text-olive-700 underline underline-offset-4">
              {t("form.back")}
            </button>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="name" label={t("form.name")} error={errors.name} className="sm:col-span-2">
              <input
                id="name"
                className="field-input"
                autoComplete="name"
                required
                maxLength={120}
                value={fields.name}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? "name-error" : undefined}
                onChange={(e) => setFields((f) => ({ ...f, name: e.target.value }))}
              />
            </Field>
            <Field id="email" label={t("form.email")} error={errors.email}>
              <input
                id="email"
                type="email"
                className="field-input"
                autoComplete="email"
                inputMode="email"
                required
                maxLength={254}
                value={fields.email}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? "email-error" : undefined}
                onChange={(e) => setFields((f) => ({ ...f, email: e.target.value }))}
              />
            </Field>
            <Field id="phone" label={t("form.phone")} error={errors.phone} hint={t("form.phoneHint")}>
              <input
                id="phone"
                type="tel"
                className="field-input"
                autoComplete="tel"
                inputMode="tel"
                required
                maxLength={25}
                value={fields.phone}
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={errors.phone ? "phone-error" : "phone-hint"}
                onChange={(e) => setFields((f) => ({ ...f, phone: e.target.value }))}
              />
            </Field>
            <Field id="notes" label={t("form.notes")} hint={t("form.notesHint")} className="sm:col-span-2">
              <textarea
                id="notes"
                rows={3}
                maxLength={500}
                className="field-input resize-y"
                value={fields.notes}
                aria-describedby="notes-hint"
                onChange={(e) => setFields((f) => ({ ...f, notes: e.target.value }))}
              />
            </Field>

            {/* Honeypot: hidden from people, tempting for bots. */}
            <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
              <label htmlFor="website">{t("form.honeypot")}</label>
              <input
                id="website"
                tabIndex={-1}
                autoComplete="off"
                value={fields.website}
                onChange={(e) => setFields((f) => ({ ...f, website: e.target.value }))}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-espresso-700">
                <input
                  type="checkbox"
                  className="mt-1 h-5 w-5 shrink-0 accent-olive-700"
                  checked={privacy}
                  onChange={(e) => setPrivacy(e.target.checked)}
                  aria-invalid={Boolean(errors.privacy)}
                  aria-describedby={errors.privacy ? "privacy-error" : undefined}
                />
                <span>
                  {t.rich("form.privacy", {
                    link: (chunks) => (
                      <Link href="/privacidad" target="_blank" className="font-semibold text-olive-800 underline underline-offset-2">
                        {chunks}
                      </Link>
                    ),
                  })}
                </span>
              </label>
              {errors.privacy && (
                <p id="privacy-error" className="field-error">
                  {errors.privacy}
                </p>
              )}
            </div>
          </div>

          <Button type="submit" size="lg" className="mt-8 w-full sm:w-auto" disabled={submitting}>
            {submitting ? t("form.submitting") : t("form.submit")}
          </Button>
        </form>
      )}
    </div>
  );
}

function Field({
  id,
  label,
  error,
  hint,
  className,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="field-error">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="field-hint">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
