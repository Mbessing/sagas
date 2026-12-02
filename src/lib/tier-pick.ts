import * as React from "react";

/** The box tier a visitor last chose in the "What's in the box" table, so the signup can record it. */
const KEY = "sagas-tier";
const EVENT = "sagas-tier";

export function setTierPick(tier: string) {
  try {
    sessionStorage.setItem(KEY, tier);
  } catch {}
  window.dispatchEvent(new Event(EVENT));
}

function read(): string | null {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
}

export function useTierPick() {
  return React.useSyncExternalStore(subscribe, read, () => null);
}

/** The edition currently selected in a one-shot page's buy box, announced so the gallery can show its pictures. */
export const EDITION_EVENT = "sagas-edition";
export function announceEdition(id: string) {
  window.dispatchEvent(new CustomEvent(EDITION_EVENT, { detail: id }));
}
