/**
 * LAUNCH STAGE: the one switch for the whole site.
 *   "prelaunch"   Notify me buttons, email signup, "Kickstarter launching soon" banner.
 *   "kickstarter" Every button and the banner go to the campaign; FAQ answers say it is live.
 *   "shop"        After the campaign: own shop with basket (mock checkout), regular prices, rating line.
 * Change the default below, or set NEXT_PUBLIC_LAUNCH_STAGE in Vercel and redeploy (no code change).
 * That is what every visitor sees. For previewing, the corner switcher (or ?stage=kickstarter in the URL)
 * changes the stage in your own browser only: both versions of each stage-dependent part are in the page
 * and <html data-stage> shows one of them (see <Staged> and globals.css).
 */
export type LaunchStage = "prelaunch" | "kickstarter" | "shop";
export const STAGES: LaunchStage[] = ["prelaunch", "kickstarter", "shop"];
export const STAGE_NAMES: Record<LaunchStage, string> = { prelaunch: "Prelaunch", kickstarter: "Kickstarter", shop: "Shop" };
export const STAGE_STORAGE_KEY = "sagas-stage";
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
    earlyBirdAnswer: "Yes. Kickstarter prices are lower than the later shop price, and everyone who backs in the first 48 hours gets a brass raven inspiration coin.",
  },
  kickstarter: {
    kickstarterUrl: KICKSTARTER_URL as string | null,
    launchLabel: "Live on Kickstarter now",
    bannerHref: KICKSTARTER_URL,
    notifyCta: "Back us on Kickstarter",
    ctaShort: "Back it",
    launchAnswer: "Now. The campaign is live on Kickstarter, so back it before it ends.",
    earlyBirdAnswer: "Yes. Kickstarter prices are lower than the later shop price, and everyone who backs in the first 48 hours gets a brass raven inspiration coin.",
    /** After the first 48 hours the coin is gone, so no answer may promise it. */
    earlyBirdAnswerAfter: "Yes. Kickstarter prices are lower than the later shop price, so back it before the campaign ends.",
  },
  shop: {
    kickstarterUrl: null as string | null,
    launchLabel: "Day Zero is out now",
    bannerHref: "/one-shots/day-zero",
    notifyCta: "Shop Day Zero",
    ctaShort: "Shop",
    launchAnswer: "Day Zero is out now. Stealing Mjölnir and Nine Days Dead are next, so sign up to hear first.",
    earlyBirdAnswer: "Kickstarter backers got lower prices, and early backers a brass raven inspiration coin. Sign up and you'll hear first about the next one-shot.",
  },
};
/** Copy for each stage, for <Staged pre={…} ks={…} shop={…}>. */
export const PRE = STAGE_COPY.prelaunch;
export const KS = STAGE_COPY.kickstarter;
export const SHOP = STAGE_COPY.shop;
export const KS_TARGET = { target: "_blank", rel: "noopener" };

const COPY = STAGE_COPY[LAUNCH_STAGE];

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

/** The small line above the hero headline, one per stage. */
export const HERO_LINE = {
  prelaunch: "Launching on Kickstarter in 2027",
  /** PLACEHOLDER rating for the shop stage. Must be the real Trustpilot score (and link) before the shop goes live. */
  rating: { score: 4.8, count: 127, source: "Trustpilot", url: null as string | null },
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

/**
 * KICKSTARTER PHASES: inside the kickstarter stage, the site switches by itself from
 *   "bonus" (first 48 hours: coin bullet, "48-hour bonus ends in…") to
 *   "after" (no coin anywhere, stretch goals first, "Campaign ends in…").
 * Set NEXT_PUBLIC_KICKSTARTER_LAUNCH_AT (ISO time, e.g. 2027-03-02T15:00:00Z) and, if the campaign is
 * not 30 days, NEXT_PUBLIC_KICKSTARTER_ENDS_AT. The switch happens in each visitor's browser at the
 * 48-hour mark, so no redeploy is needed. Preview with ?stage=kickstarter-48h or ?stage=kickstarter-after.
 */
export type KsPhase = "bonus" | "after";
const HOUR = 3600_000;
/** PLACEHOLDER launch time (so previews count down) until the real one is set in Vercel. */
const ksLaunchAt = Date.parse(process.env.NEXT_PUBLIC_KICKSTARTER_LAUNCH_AT || "2026-12-03T09:00:00Z");
export const KICKSTARTER = {
  launchAt: ksLaunchAt,
  bonusEndsAt: ksLaunchAt + 48 * HOUR,
  endsAt: process.env.NEXT_PUBLIC_KICKSTARTER_ENDS_AT ? Date.parse(process.env.NEXT_PUBLIC_KICKSTARTER_ENDS_AT) : ksLaunchAt + 30 * 24 * HOUR,
  /** PLACEHOLDER numbers. Update by hand during the campaign (Kickstarter has no public API, and its
   *  embed widget is a fixed card that doesn't fit the site). */
  progress: { backers: 1284, percentFunded: 245 },
  /** PLACEHOLDER: the stretch goals reached so far, shortest names first. */
  stretchUnlocked: ["bonus Foundry scenes", "linen battle maps"],
};
export const KS_PHASE_KEY = "sagas-ks-phase";
/** The phase from the clock, used when nobody picked one in the switcher. */
export const ksPhaseNow = (now = Date.now()): KsPhase => (now < KICKSTARTER.bonusEndsAt ? "bonus" : "after");

/** The four choices in the switcher and in ?stage=. */
export const STAGE_PICKS = [
  { id: "prelaunch", label: "Prelaunch", stage: "prelaunch", phase: null },
  { id: "kickstarter-48h", label: "KS 48h", stage: "kickstarter", phase: "bonus" },
  { id: "kickstarter-after", label: "KS after", stage: "kickstarter", phase: "after" },
  { id: "shop", label: "Shop", stage: "shop", phase: null },
] as const;

/** Runs before paint: ?stage=… (remembered) or a remembered pick overrides the deployed stage in this browser only. */
export const stageBootScript = `(function(){try{var d=document.documentElement,ls=localStorage,picks=${JSON.stringify(STAGE_PICKS)},ids=${JSON.stringify(STAGES)};var q=new URLSearchParams(location.search).get("stage");var p=null;for(var i=0;i<picks.length;i++){if(picks[i].id===q)p=picks[i]}if(q==="kickstarter")p={stage:"kickstarter",phase:null};if(p){ls.setItem("${STAGE_STORAGE_KEY}",p.stage);if(p.phase){ls.setItem("${KS_PHASE_KEY}",p.phase)}else{ls.removeItem("${KS_PHASE_KEY}")}}var s=ls.getItem("${STAGE_STORAGE_KEY}");if(s&&ids.indexOf(s)>-1){d.dataset.stage=s}d.dataset.ksPhase=ls.getItem("${KS_PHASE_KEY}")||(Date.now()<${KICKSTARTER.bonusEndsAt}?"bonus":"after")}catch(e){}})();`;

/** GPSR product safety: who makes the box. PLACEHOLDER until the company is registered (see the shop legal PR). */
export const MAKER = { name: "Sagas", address: "address to come, Denmark" };
export const SAFETY_LINE = "Ages 14+. Not for children under 3: small parts.";
