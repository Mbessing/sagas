/**
 * Extra content for each one-shot page: story, scenes, characters, Saga-specific FAQ.
 * PLACEHOLDER COPY (Dec 2026): written for the layout, to be checked against the real manual.
 * Never spoil past the setup. Character names are invented, not real people.
 * A one-shot without an entry here shows only the sections that don't need it.
 */
export type Scene = { act: string; title: string; line: string; icon: "train" | "car" | "flask" | "castle" };
export type Character = { role: string; name: string; tag: string; line: string; icon: "nurse" | "electrician" | "courier" | "bouncer" | "police" | "chef" };
export type SagaDetails = {
  storyTitle: string;
  story: string[];
  scenes: Scene[];
  characters: Character[];
  faq: { q: string; a: string }[];
};

export const SAGA_DETAILS: Record<string, SagaDetails> = {
  "day-zero": {
    storyTitle: "The night the city fell.",
    story: [
      "At 23:47 the emergency alert goes out. The Red Fever, a sickness nobody had a name for an hour ago, is in Copenhagen. Anyone bitten turns within minutes, and the turned hunt by sound.",
      "The army is pulling out from Kastellet, the old star fortress by the harbour. One last helicopter lifts off at 06:00. Between you and it lie six kilometres of dark city, a stalled metro and everyone else who got the same message.",
      "You're not soldiers. You're a nurse, an electrician, a courier, a bouncer, a police officer and a chef. Tonight, you're all the help you've got.",
    ],
    scenes: [
      { act: "Act I", title: "Under Nørreport", line: "The metro stops between stations. The lights go out. Something is moving in the tunnel.", icon: "train" },
      { act: "Act II", title: "Dronning Louises Bro", line: "A bridge jammed with abandoned cars, water on both sides. Quiet is the only way across.", icon: "car" },
      { act: "Act III", title: "Panum Institute", line: "The university labs are dark, but someone inside is still answering the radio.", icon: "flask" },
      { act: "Finale", title: "Kastellet, 05:40", line: "The ramparts, the rotors, and twenty minutes to get everyone up the hill.", icon: "castle" },
    ],
    characters: [
      { role: "Nurse", name: "Ida Holm", tag: "Healer", line: "Keeps people alive, and knows exactly how the Fever spreads.", icon: "nurse" },
      { role: "Electrician", name: "Rasmus Bech", tag: "Fixer", line: "Opens locked doors and brings dead lights back on.", icon: "electrician" },
      { role: "Courier", name: "Amina Sahl", tag: "Scout", line: "Knows every back street, and runs faster than anyone.", icon: "courier" },
      { role: "Bouncer", name: "Kasper Lund", tag: "Wall", line: "Big, calm, and very hard to get past.", icon: "bouncer" },
      { role: "Police officer", name: "Sofie Krag", tag: "Shooter", line: "Carries the only gun. Every shot is loud.", icon: "police" },
      { role: "Chef", name: "Theo Marsk", tag: "Support", line: "Sharp knives, quick hands, and the group's morale.", icon: "chef" },
    ],
    faq: [
      { q: "Can we play with only 3 players?", a: "Yes. Every fight in the manual scales from 3 to 6 players, and the survivors nobody picks become people you can find and save along the way." },
      { q: "How scary is it?", a: "Tense more than gory. The manual opens with content notes and a simple lines-and-veils page, so the table agrees on what stays off screen." },
      { q: "Do we need to know Copenhagen?", a: "No. The maps and handouts show everything the players need. If you live here, you'll just spot the details." },
      { q: "Can we bring our own characters?", a: "The ready-made survivors work best, but a sidebar shows how to bring your own level 3 characters into the story." },
      { q: "How long does the DM need to prep?", a: "About an hour with the manual. Every scene opens with a one-page brief, and the screen holds the rules you'll look up most." },
    ],
  },
};

/** Labelled flat-lay of the Day Zero box: where each part sits in the spread photo (percent of width/height). */
export const FLATLAY_PINS: { n: number; label: string; x: number; y: number }[] = [
  { n: 1, label: "DM screen, 4 panels", x: 16, y: 22 },
  { n: 2, label: "DM manual", x: 27, y: 33 },
  { n: 3, label: "The box", x: 54, y: 14 },
  { n: 4, label: "25+ tokens in a tray", x: 76, y: 36 },
  { n: 5, label: "3 battle maps + world map", x: 7, y: 52 },
  { n: 6, label: "6 survivor sheets", x: 46, y: 64 },
  { n: 7, label: "7-piece dice set", x: 72, y: 83 },
  { n: 8, label: "Cotton dice bag", x: 88, y: 70 },
];
