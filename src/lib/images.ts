/**
 * Image slots. Drop a file into /public/images with the file name below and
 * set `src` to "/images/<file>". While `src` is null the site shows its
 * built-in placeholder (the drawn box lid or a pattern).
 */
export type Slot = {
  src: string | null;
  file: string;
  alt: string;
  width: number;
  height: number;
};

const slot = (file: string, width: number, height: number, alt: string): Slot => ({ src: null, file, width, height, alt });

export const IMAGES = {
  /** Day Zero box on a table. hero-box.jpg in /public/images is the earlier Drowned Bell test image, kept but not used. */
  heroBox: slot("hero-box-day-zero.jpg", 1254, 1254, "The Sagas box for Day Zero, on a table at night"),
  /** Flat, front-on lid art for each one-shot (square). Until set, the drawn lid is shown. */
  lidDayZero: slot("lid-day-zero.jpg", 1200, 1200, "Box lid for Day Zero, the Copenhagen skyline at night"),
  lidMjolnir: slot("lid-stealing-mjolnir.jpg", 1200, 1200, "Box lid for Stealing Mjölnir, a giant's hall in the mountains"),
  lidNineDaysDead: slot("lid-nine-days-dead.jpg", 1200, 1200, "Box lid for Nine Days Dead, the underworld"),
  /** 4:5 posters for the one-shot cards. One shared system: title on top, emblem in a sunburst, skyline at the bottom. */
  // AI PLACEHOLDER (Magnus's generated poster). Replace with final key art.
  posterDayZero: { ...slot("poster-day-zero-v2.jpg", 1122, 1402, "Day Zero poster: a zombie hand inside a green sun over a dark city skyline"), src: "/images/poster-day-zero-v2.jpg" },
  // AI PLACEHOLDER (Magnus's generated poster). Replace with final key art.
  posterMjolnir: { ...slot("poster-stealing-mjolnir.jpg", 1122, 1402, "Stealing Mjölnir poster: Thor's hammer in a pale blue sun over a snowy Norse longhouse"), src: "/images/poster-stealing-mjolnir.jpg" },
  // AI PLACEHOLDER (Magnus's generated poster). Replace with final key art.
  posterNineDaysDead: { ...slot("poster-nine-days-dead.jpg", 1122, 1402, "Nine Days Dead poster: a horned, burning skull in an orange sun over figures climbing out of a lava-filled underworld"), src: "/images/poster-nine-days-dead.jpg" },
  /** Hero: everything in the box fanned out, cut out on a transparent background (PNG). Until set, a drawn spread is shown. */
  // AI PLACEHOLDER (generated concept render, background removed). Replace with a photo of the real prototype.
  spread: { ...slot("spread-day-zero-v3.png", 1518, 1011, "Everything in the Day Zero box: the box, DM manual, DM screen, city battle map, token tray, six survivor sheets (nurse, electrician, courier, bouncer, police officer, chef), green dice and a dice bag"), src: "/images/spread-day-zero-v3.png" },
  /** Dark, moody full-width photo behind the hero text (a table at night, a map wall). Darkened automatically. */
  heroBackdrop: slot("hero-backdrop.jpg", 2400, 1350, ""),
  /** Real groups playing a one-shot. Use real playtest photos only. */
  // AI PLACEHOLDER: generated "in action" concept images, not real playtests. Replace with real photos.
  tablePhoto1: { ...slot("table-1-kitchen.jpg", 1536, 1024, "Concept image: eight friends playing Day Zero around a kitchen table at night"), src: "/images/table-1-kitchen.jpg" },
  tablePhoto2: { ...slot("table-2-gm-wide.jpg", 1536, 550, "Concept image: a DM grinning behind the Day Zero screen"), src: "/images/table-2-gm-wide.jpg" },
  tablePhoto3: { ...slot("table-3-close.jpg", 699, 466, "Concept image: a player moving a token on the Day Zero battle map"), src: "/images/table-3-close.jpg" },
  tablePhoto4: { ...slot("table-4-garden.jpg", 699, 466, "Concept image: friends playing Day Zero at a garden table in summer"), src: "/images/table-4-garden.jpg" },
  flatlay: slot("flatlay.jpg", 2400, 1600, "Everything in the box laid out: GM manual, battle maps, tokens, character sheets, dice, GM screen and soundtrack card"),
  tableNight: slot("table-night.jpg", 2400, 1350, "Friends around a table at night playing Day Zero, maps and dice spread out"),
  gmScreen: { ...slot("gm-screen-v3.jpg", 800, 800, "The Day Zero box"), src: "/images/gm-screen-v3.jpg" }, // AI PLACEHOLDER crop of the concept render
  mapsTokens: { ...slot("maps-tokens-v3.jpg", 800, 800, "Day Zero tokens in the box tray"), src: "/images/maps-tokens-v3.jpg" }, // AI PLACEHOLDER crop of the concept render
  heroSheets: { ...slot("hero-sheets-v3.jpg", 800, 800, "Day Zero survivor sheets"), src: "/images/hero-sheets-v3.jpg" }, // AI PLACEHOLDER crop of the concept render
  gift: slot("gift.jpg", 1600, 1200, "The Sagas box wrapped as a gift"),
  dicePack: slot("dice-pack.jpg", 1200, 900, "Party dice pack: five dice sets"),
  mapPack: slot("map-pack.jpg", 1200, 900, "Map and token pack"),
  diceTray: slot("dice-tray.jpg", 1200, 900, "Fold-flat dice tray"),
  hostRefill: slot("host-refill.jpg", 1200, 900, "Host refill pack of character sheets and handouts"),
  /** Tier table thumbnails, square. Until set, a marked placeholder shows. */
  boxCore: slot("box-core.jpg", 800, 800, "The Core box: a full-art mailer box"),
  boxCollectors: slot("box-collectors.jpg", 800, 800, "The Collector's box: a magnetic book box"),
  social: slot("social.jpg", 1200, 630, "Sagas: a whole adventure in one box"),
} satisfies Record<string, Slot>;

export type SlotName = keyof typeof IMAGES;

/** Looping, muted video for the homepage hero. Shown instead of the hero image once `src` is set (MP4, under ~4 MB, 6–12 s). */
export const HERO_VIDEO = { src: null as string | null, poster: undefined as string | undefined };

/**
 * Illustrated explainer for "How it works" (16:9, MP4, ideally under 60 s, with captions burned in or a .vtt).
 * While src is null the section shows a still with a "coming soon" play button. The video only
 * downloads when someone presses play.
 */
export const EXPLAINER_VIDEO = {
  src: null as string | null,
  /** Still shown before play (16:9). Falls back to the kitchen-table concept image. */
  poster: null as string | null,
  title: "How a Saga works, in one minute",
};

/** Founder photo for the "who's behind Sagas" block (square, 800 × 800). */
export const FOUNDER_PHOTO = { src: null as string | null, alt: "Magnus, founder of Sagas" };
