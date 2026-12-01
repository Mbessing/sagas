import * as React from "react";
import { LAUNCH_STAGE } from "@/lib/site";

/** Which version the deployed stage shows; "shop" uses the Kickstarter version for now. */
const LIVE: "pre" | "ks" = LAUNCH_STAGE === "prelaunch" ? "pre" : "ks";

/**
 * Renders both the prelaunch and the Kickstarter version of a part; CSS on <html data-stage>
 * shows one (globals.css). The wrappers use display: contents, so layout is as if only the
 * visible child were there. Use as="div" around block content.
 *
 * SEO: the version for the deployed stage (NEXT_PUBLIC_LAUNCH_STAGE) is the one visitors and
 * Google see. The other version carries data-nosnippet, so Google never quotes it in results
 * (no "Live on Kickstarter now" in search before the campaign is live).
 */
export function Staged({ pre, ks, as: Tag = "span" }: { pre: React.ReactNode; ks: React.ReactNode; as?: "span" | "div" }) {
  return (
    <>
      <Tag className="stage-pre contents" data-nosnippet={LIVE === "pre" ? undefined : ""}>{pre}</Tag>
      <Tag className="stage-ks contents" data-nosnippet={LIVE === "ks" ? undefined : ""}>{ks}</Tag>
    </>
  );
}
