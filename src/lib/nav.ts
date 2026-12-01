/** Main menu. "One-shots" opens a dropdown with the three Sagas (each has its own page);
 *  the link itself still scrolls to the line-up on the homepage. */
export const NAV = [
  { href: "/#one-shots", label: "One-shots", dropdown: true },
  { href: "/#whats-in-the-box", label: "What's in the box" },
  { href: "/#at-the-table", label: "How it plays" },
  { href: "/faq", label: "FAQ" },
  { href: "/about", label: "About" },
] as const;
