import { type SlotName } from "./images";

/**
 * Extra content for each one-shot page: the story.
 * PLACEHOLDER COPY (Dec 2026): written for the layout, to be checked against the real manual.
 * Never spoil past the setup.
 * A one-shot without an entry here shows only the sections that don't need it.
 */
export type SagaDetails = {
  storyTitle: string;
  /** Read after the tagline. Keep the whole story to 3–4 sentences. */
  story: string[];
  /** One wide atmosphere picture under the story. */
  storyImage: SlotName;
  /** Three quick answers. PLACEHOLDER until real reviews replace this block. */
  faq: { q: string; a: string }[];
};

export const SAGA_DETAILS: Record<string, SagaDetails> = {
  "day-zero": {
    storyTitle: "The night the city fell.",
    story: [
      "You're not soldiers. You're a nurse, an electrician, a courier, a bouncer, a police officer and a chef. Tonight, you're all the help you've got.",
    ],
    storyImage: "tablePhoto2",
    faq: [
      { q: "Do I need the D&D books?", a: "No. The manual, DM screen and character sheets hold every rule you need for the night. Players need no experience at all." },
      { q: "Is it OK for a first-time DM?", a: "Yes. The manual starts with a short 5E quick-start and walks you through every scene, so you can run it after one read." },
      { q: "How long does it take?", a: "One evening: 4–5 hours with 3–6 players and a DM. There's almost no prep. Read the manual, open the box and play." },
    ],
  },
};
