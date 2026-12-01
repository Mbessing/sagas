/** Launch settings. Edit these as plans firm up. */
export const SITE = {
  name: "Sagas",
  url: "https://sagas-mu.vercel.app",
  /** Set to the Kickstarter pre-launch page once it exists; buttons appear automatically. */
  kickstarterUrl: null as string | null,
  launchLabel: "Kickstarter launching soon",
  /** Main call to action until the campaign is live. */
  notifyCta: "Notify me on Kickstarter",
  /** No "D&D" here: it is a trademark, and the blackletter & reads badly. */
  headline: "Ready-to-play one-shots.",
  /** Contact shown on the About page, footer and privacy page.
   *  PLACEHOLDER: playsagas.com is not registered yet. Swap for a real inbox before sharing the site. */
  contactEmail: "hello@playsagas.com" as string | null,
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
  rating: null as null | { score: number; count: number; label: string; url?: string },
  listSize: null as null | number,
};

/** Free sample PDF offered for an email. Turn on once the PDF exists and Klaviyo sends it. */
export const FREE_SAMPLE = {
  enabled: false,
  title: "Read the first scene free",
  body: "The opening scene of Day Zero and one ready-to-play survivor, as a printable PDF. Run it tonight and see if Sagas is for your table.",
};

/** Where "Notify me on Kickstarter" goes: the pre-launch page once it exists, otherwise the email signup. */
export const notifyHref = SITE.kickstarterUrl ?? "/#signup";
