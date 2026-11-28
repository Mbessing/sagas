/** Launch settings. Edit these as plans firm up. */
export const SITE = {
  name: "Sagas",
  url: "https://sagas-mu.vercel.app",
  /** Set to the Kickstarter pre-launch page once it exists; buttons appear automatically. */
  kickstarterUrl: null as string | null,
  launchLabel: "Kickstarter launching soon",
  /** Uses "D&D" for clarity. Check the trademark position before launch; "5e" is the safe alternative. */
  headline: "A whole D&D adventure in one box.",
  /** Contact shown on the privacy page. Add a real address before sharing the site. */
  contactEmail: null as string | null,
  privacyController: "Magnus Bessing (Sagas, working name), Denmark",
};

/**
 * Social proof in the hero.
 *
 * SAMPLE DATA: the numbers below are invented so the showcase looks like a
 * finished shop. `sample: true` shows a "sample reviews" note in the footer.
 * Replace with real numbers (or set rating to null) before any real launch.
 * Never ship invented reviews to customers.
 */
export const PROOF = {
  sample: true,
  rating: { score: 4.8, count: 127, label: "game nights" } as null | { score: number; count: number; label: string; url?: string },
  listSize: null as null | number,
};

/** Free sample PDF offered for an email. Turn on once the PDF exists and Klaviyo sends it. */
export const FREE_SAMPLE = {
  enabled: false,
  title: "Read the first scene free",
  body: "The opening scene of Day Zero and one ready-to-play survivor, as a printable PDF. Run it tonight and see if Sagas is for your table.",
};
