/**
 * LAUNCH STAGE: the one switch for the whole site.
 *   "prelaunch"   Notify me buttons, email signup, "Kickstarter launching soon" banner.
 *   "kickstarter" Every button and the banner go to the campaign; FAQ answers say it is live.
 *   "shop"        Stub for after the campaign (own shop). Not designed yet: behaves like "kickstarter".
 * Change the default below, or set NEXT_PUBLIC_LAUNCH_STAGE in Vercel and redeploy (no code change).
 */
export type LaunchStage = "prelaunch" | "kickstarter" | "shop";
const STAGES: LaunchStage[] = ["prelaunch", "kickstarter", "shop"];
const envStage = process.env.NEXT_PUBLIC_LAUNCH_STAGE as LaunchStage | undefined;
export const LAUNCH_STAGE: LaunchStage = envStage && STAGES.includes(envStage) ? envStage : "prelaunch";

/** PLACEHOLDER: the real campaign link goes here once Kickstarter gives us one. */
const KICKSTARTER_URL = "https://www.kickstarter.com/projects/sagas/sagas";

const STAGE_COPY = {
  prelaunch: {
    kickstarterUrl: null as string | null,
    launchLabel: "Kickstarter launching soon",
    bannerHref: "/#signup",
    notifyCta: "Notify me on Kickstarter",
    ctaShort: "Notify me",
    launchAnswer: "In 2027. Sign up and you'll be the first to know.",
    earlyBirdAnswer: "Yes. Backers who join in the first 48 hours get the lowest price.",
  },
  kickstarter: {
    kickstarterUrl: KICKSTARTER_URL as string | null,
    launchLabel: "Live on Kickstarter now",
    bannerHref: KICKSTARTER_URL,
    notifyCta: "Back us on Kickstarter",
    ctaShort: "Back it",
    launchAnswer: "Now. The campaign is live on Kickstarter, so back it before it ends.",
    earlyBirdAnswer: "Yes, for the first 48 hours of the campaign. After that the regular price applies.",
  },
};
const COPY = LAUNCH_STAGE === "prelaunch" ? STAGE_COPY.prelaunch : STAGE_COPY.kickstarter; // "shop" is a stub

/** Launch settings. Edit these as plans firm up. */
export const SITE = {
  name: "Sagas",
  url: "https://sagas-mu.vercel.app",
  stage: LAUNCH_STAGE,
  ...COPY,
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

/** Where the main button goes: the campaign once it is live, otherwise the email signup. */
export const notifyHref = SITE.kickstarterUrl ?? "/#signup";
/** Campaign links open in a new tab; on-site links don't. */
export const notifyTarget = SITE.kickstarterUrl ? { target: "_blank", rel: "noopener" } : {};
