"use client";

import { useSyncExternalStore } from "react";

/**
 * Cookie consent state, stored in localStorage (not a cookie).
 * Categories: "necessary" (always on) and "external" (Google Maps embed).
 * No analytics or advertising tools are used on this site.
 */
export type ConsentState = { external: boolean; decidedAt: string; version: number };

const KEY = "cr_consent";
const VERSION = 1;
const EVENT = "cr-consent-change";
const OPEN_EVENT = "cr-consent-open";

function read(): ConsentState | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ConsentState;
    return parsed.version === VERSION ? parsed : null;
  } catch {
    return null;
  }
}

let cache: { raw: string | null; value: ConsentState | null } = { raw: null, value: null };

function getSnapshot(): ConsentState | null {
  const raw = typeof window === "undefined" ? null : localStorage.getItem(KEY);
  if (raw !== cache.raw) cache = { raw, value: read() };
  return cache.value;
}

function subscribe(callback: () => void) {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export function saveConsent(external: boolean) {
  const value: ConsentState = { external, decidedAt: new Date().toISOString(), version: VERSION };
  localStorage.setItem(KEY, JSON.stringify(value));
  window.dispatchEvent(new Event(EVENT));
}

/** undefined = not yet known (server render), null = no decision yet. */
export function useConsent(): ConsentState | null | undefined {
  return useSyncExternalStore(subscribe, getSnapshot, () => undefined);
}

export function openConsentSettings() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

export function onOpenConsentSettings(callback: () => void) {
  window.addEventListener(OPEN_EVENT, callback);
  return () => window.removeEventListener(OPEN_EVENT, callback);
}
