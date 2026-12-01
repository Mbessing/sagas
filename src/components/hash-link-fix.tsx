"use client";

import * as React from "react";

/**
 * Clicking a link to the section you already jumped to (same page, same #hash) is a no-op in
 * Next.js: the URL doesn't change, so nothing scrolls. This makes such clicks scroll to the
 * section every time (header menu, phone menu, buttons, footer). It doesn't block the click,
 * so menus still close; it only adds the scroll the router skips.
 */
export function HashLinkFix() {
  React.useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || (a.target && a.target !== "_self")) return;
      const url = new URL(a.href, location.href);
      if (!url.hash || url.origin !== location.origin || url.pathname !== location.pathname || url.hash !== location.hash) return;
      const el = document.getElementById(decodeURIComponent(url.hash.slice(1)));
      if (!el) return;
      // Wait a beat so a closing menu can unlock page scrolling first.
      window.setTimeout(() => el.scrollIntoView({ block: "start" }), 60);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
  return null;
}
