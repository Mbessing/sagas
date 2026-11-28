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
  /** Saga I box on a table. hero-box.jpg in /public/images is the earlier Drowned Bell test image, kept but not used. */
  heroBox: slot("hero-box-day-zero.jpg", 1254, 1254, "The Sagas box for Saga I: Day Zero, on a table at night"),
  /** Flat, front-on lid art for each Saga (square). Until set, the drawn lid is shown. */
  lidDayZero: slot("lid-day-zero.jpg", 1200, 1200, "Box lid for Saga I: Day Zero, the Copenhagen skyline at night"),
  lidMjolnir: slot("lid-stealing-mjolnir.jpg", 1200, 1200, "Box lid for Saga II: Stealing Mjölnir, a giant's hall in the mountains"),
  lidNineDaysDead: slot("lid-nine-days-dead.jpg", 1200, 1200, "Box lid for Saga III: Nine Days Dead, the roots of the world tree"),
  /** Hero: everything in the box fanned out, cut out on a transparent background (PNG). Until set, a drawn spread is shown. */
  spread: slot("spread.png", 1400, 1400, "Everything in the Day Zero box fanned out: survivor sheets, battle map, GM manual, GM screen, soundtrack card, tokens and dice"),
  /** Dark, moody full-width photo behind the hero text (a table at night, a map wall). Darkened automatically. */
  heroBackdrop: slot("hero-backdrop.jpg", 2400, 1350, ""),
  /** Real groups playing a Saga. Use real playtest photos only. */
  tablePhoto1: slot("table-1.jpg", 1500, 1000, "A group playing Day Zero around a kitchen table"),
  tablePhoto2: slot("table-2.jpg", 1500, 1000, "Players leaning over the battle map"),
  tablePhoto3: slot("table-3.jpg", 1500, 1000, "A Game Master behind the screen reading aloud"),
  flatlay: slot("flatlay.jpg", 2400, 1600, "Everything in the box laid out: GM manual, battle maps, tokens, hero sheets, dice, GM screen and soundtrack card"),
  tableNight: slot("table-night.jpg", 2400, 1350, "Friends around a table at night playing Saga I, maps and dice spread out"),
  gmScreen: slot("gm-screen.jpg", 1200, 1200, "The GM screen standing on the table"),
  mapsTokens: slot("maps-tokens.jpg", 1200, 1200, "Battle map of a Copenhagen metro station with tokens on it"),
  heroSheets: slot("hero-sheets.jpg", 1200, 1200, "Survivor sheets, each with a sealed secret"),
  gift: slot("gift.jpg", 1600, 1200, "The Sagas box wrapped as a gift"),
  dicePack: slot("dice-pack.jpg", 1200, 900, "Party dice pack: five dice sets"),
  mapPack: slot("map-pack.jpg", 1200, 900, "Map and token pack"),
  diceTray: slot("dice-tray.jpg", 1200, 900, "Fold-flat dice tray"),
  hostRefill: slot("host-refill.jpg", 1200, 900, "Host refill pack of hero sheets and handouts"),
  social: slot("social.jpg", 1200, 630, "Sagas: a whole adventure in one box"),
} satisfies Record<string, Slot>;

export type SlotName = keyof typeof IMAGES;

/** Looping, muted video for the homepage hero. Shown instead of the hero image once `src` is set (MP4, under ~4 MB, 6–12 s). */
export const HERO_VIDEO = { src: null as string | null, poster: undefined as string | undefined };

/** Founder photo for the "who's behind Sagas" block (square, 800 × 800). */
export const FOUNDER_PHOTO = { src: null as string | null, alt: "Magnus, founder of Sagas" };
