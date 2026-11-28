"use client";

import * as React from "react";
import { DEFAULT_STYLE, STYLE_STORAGE_KEY, isStyleId, type StyleId } from "@/lib/styles";

/** The active style lives on <html data-style>, set before hydration by the boot script. */
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-style"] });
  return () => observer.disconnect();
}

function readStyle(): StyleId {
  const s = document.documentElement.dataset.style;
  return isStyleId(s) ? s : DEFAULT_STYLE;
}

export function setSagaStyle(s: StyleId) {
  document.documentElement.dataset.style = s;
  try {
    localStorage.setItem(STYLE_STORAGE_KEY, s);
  } catch {}
}

export function useSagaStyle() {
  const style = React.useSyncExternalStore(subscribe, readStyle, () => DEFAULT_STYLE);
  return { style, setStyle: setSagaStyle };
}

/** Reads CSS custom properties for the active style, re-reading whenever the style changes. */
export function useCssVars(names: readonly string[]): Record<string, string> {
  const key = names.join(",");
  const getSnapshot = React.useCallback(() => {
    const cs = getComputedStyle(document.documentElement);
    return key
      .split(",")
      .map((n) => cs.getPropertyValue(`--${n}`).trim())
      .join("\u0001");
  }, [key]);
  const snapshot = React.useSyncExternalStore(subscribe, getSnapshot, () => "");
  return React.useMemo(() => {
    const vals = snapshot ? snapshot.split("\u0001") : [];
    return Object.fromEntries(key.split(",").map((n, i) => [n, vals[i] ?? ""]));
  }, [snapshot, key]);
}
