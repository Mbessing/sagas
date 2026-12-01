import * as React from "react";

/**
 * Renders both the prelaunch and the Kickstarter version of a part; CSS on <html data-stage>
 * shows one (globals.css). The wrappers use display: contents, so layout is as if only the
 * visible child were there. Use as="div" around block content.
 */
export function Staged({ pre, ks, as: Tag = "span" }: { pre: React.ReactNode; ks: React.ReactNode; as?: "span" | "div" }) {
  return (
    <>
      <Tag className="stage-pre contents">{pre}</Tag>
      <Tag className="stage-ks contents">{ks}</Tag>
    </>
  );
}
