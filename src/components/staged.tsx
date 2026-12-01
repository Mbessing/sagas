import * as React from "react";
import { LAUNCH_STAGE, type LaunchStage } from "@/lib/site";

/**
 * Renders one version of a part per launch stage; CSS on <html data-stage> shows the one that
 * matches (globals.css). Without a `shop` version, the shop stage shows the Kickstarter version.
 * The wrappers use display: contents, so layout is as if only the visible child were there.
 * Use as="div" around block content.
 *
 * SEO: the version for the deployed stage (NEXT_PUBLIC_LAUNCH_STAGE) is the one visitors and
 * Google see. The others carry data-nosnippet, so Google never quotes them in results
 * (no "Live on Kickstarter now" in search before the campaign is live).
 */
export function Staged({
  pre,
  ks,
  shop,
  as: Tag = "span",
}: {
  pre: React.ReactNode;
  ks: React.ReactNode;
  shop?: React.ReactNode;
  as?: "span" | "div";
}) {
  const hasShop = shop !== undefined;
  const shows = (s: LaunchStage) => (s === LAUNCH_STAGE ? undefined : "");
  return (
    <>
      <Tag className="stage-pre contents" data-nosnippet={shows("prelaunch")}>{pre}</Tag>
      <Tag
        className={hasShop ? "stage-ks stage-not-shop contents" : "stage-ks contents"}
        data-nosnippet={LAUNCH_STAGE === "kickstarter" || (LAUNCH_STAGE === "shop" && !hasShop) ? undefined : ""}
      >
        {ks}
      </Tag>
      {hasShop && <Tag className="stage-shop contents" data-nosnippet={shows("shop")}>{shop}</Tag>}
    </>
  );
}
