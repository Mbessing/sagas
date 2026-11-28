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
  heroBox: { ...slot("hero-box.jpg", 1254, 1254, "The Sagas box for Saga I: The Drowned Bell, on a dark wooden table by candlelight"), src: "/images/hero-box.jpg" }, // AI placeholder, replace with a prototype photo
  flatlay: slot("flatlay.jpg", 2400, 1600, "Everything in the box laid out: GM manual, battle maps, tokens, hero sheets, dice, GM screen and soundtrack card"),
  tableNight: slot("table-night.jpg", 2400, 1350, "Friends around a table at night playing Saga I, maps and dice spread out"),
  gmScreen: slot("gm-screen.jpg", 1200, 1200, "The GM screen standing on the table"),
  mapsTokens: slot("maps-tokens.jpg", 1200, 1200, "Battle map of a frozen village with tokens on it"),
  heroSheets: slot("hero-sheets.jpg", 1200, 1200, "Five hero sheets with a sealed secret"),
  gift: slot("gift.jpg", 1600, 1200, "The Sagas box wrapped as a gift"),
  dicePack: slot("dice-pack.jpg", 1200, 900, "Party dice pack: five dice sets"),
  mapPack: slot("map-pack.jpg", 1200, 900, "Map and token pack"),
  diceTray: slot("dice-tray.jpg", 1200, 900, "Fold-flat dice tray"),
  hostRefill: slot("host-refill.jpg", 1200, 900, "Host refill pack of hero sheets and handouts"),
  social: slot("social.jpg", 1200, 630, "Sagas: a whole adventure in one box"),
} satisfies Record<string, Slot>;

export type SlotName = keyof typeof IMAGES;

/** Looping, muted video for the homepage hero. Shown instead of the hero image once `src` is set (MP4, under ~4 MB, 6–12 s). */
export const HERO_VIDEO = { src: null as string | null, poster: "/images/hero-box.jpg" };

/** Founder photo for the "who's behind Sagas" block (square, 800 × 800). */
export const FOUNDER_PHOTO = { src: null as string | null, alt: "Magnus, founder of Sagas" };
