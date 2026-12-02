/**
 * Extra content for each one-shot page: the story.
 * PLACEHOLDER COPY (Dec 2026): written for the layout, to be checked against the real manual.
 * Never spoil past the setup.
 * A one-shot without an entry here shows only the sections that don't need it.
 */
export type SagaDetails = {
  storyTitle: string;
  story: string[];
};

export const SAGA_DETAILS: Record<string, SagaDetails> = {
  "day-zero": {
    storyTitle: "The night the city fell.",
    story: [
      "The army is pulling out from Kastellet, the old star fortress by the harbour. One last helicopter lifts off at 06:00. Between you and it lie six kilometres of dark city, a stalled metro and everyone else who got the same message.",
      "You're not soldiers. You're a nurse, an electrician, a courier, a bouncer, a police officer and a chef. Tonight, you're all the help you've got.",
    ],
  },
};
