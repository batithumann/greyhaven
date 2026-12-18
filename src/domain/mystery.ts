export const clues = {
  "northbridge-station-log": {
    title: "Northbridge station log",
    note: "At 02:10, a signal came from Eastwick after its line had closed.",
  },
  "eastwick-maintenance-log": {
    title: "Eastwick maintenance log",
    note: "The fixed signal lamp was removed at 23:40. No overnight services were authorized.",
  },
  "iona-testimony": {
    title: "Iona's testimony",
    note: "Someone used a hand lamp to request a clear line. Look for the signal-box key register at Greyhaven Depot.",
  },
  "depot-key-register": {
    title: "Greyhaven Depot key register",
    note: "Someone signed out Eastwick's spare signal-box key at 01:45 as “Night Relief.” The roster lists no relief shift that night.",
  },
  "mara-testimony": {
    title: "Mara's testimony",
    note: "“Night Relief” was the old yard crew's sign-off. Mara saw it chalked on a withdrawn inspection coach that left Greyhaven just before midnight.",
  },
  "inspection-report": {
    title: "Eastwick inspection report",
    note: "Elsie Venn closed the bridge after an emergency inspection. She found a salt-stained crate marked for Brackwater's tide office.",
  },
  "tide-manifest": {
    title: "Brackwater tide manifest",
    note: "The Order of the Drowned Star moved the crate to the altar on Black Reef. Their manifest calls for the waking of Cthulhu.",
  },
  "ritual-sealed": {
    title: "The Black Reef seal",
    note: "Two ward stones sealed the altar. Cthulhu's summons failed.",
  },
};

export type ClueId = keyof typeof clues;

export const followUps = {
  signal: {
    requires: ["northbridge-station-log", "eastwick-maintenance-log"],
    testimony: "iona-testimony",
    hint: "Ask Iona about the signal.",
    question: "Ask Iona who could have sent the signal after the lamp was removed.",
    answer: "Iona: I found fresh lamp oil on the sill. Someone brought a hand lamp and called for a clear line. The key register went to Greyhaven Depot. Start there.",
  },
  "night-relief": {
    requires: ["depot-key-register"],
    testimony: "mara-testimony",
    hint: "Show Mara the Night Relief entry.",
    question: "Ask Mara what “Night Relief” meant in the key register.",
    answer: "Mara: Night Relief was the old yard crew's sign-off. I saw it chalked on an empty inspection coach just before midnight. That coach had been withdrawn from service. Check the run log at the depot.",
  },
} as const satisfies Record<string, {
  requires: readonly ClueId[];
  testimony: ClueId;
  hint: string;
  question: string;
  answer: string;
}>;

export type FollowUpId = keyof typeof followUps;
type FollowUp = (typeof followUps)[FollowUpId];
export type BoardClueId = Exclude<ClueId, FollowUp["testimony"] | "ritual-sealed">;

export const boardCluePrerequisites: Partial<Record<BoardClueId, ClueId>> = {
  "depot-key-register": "iona-testimony",
  "inspection-report": "mara-testimony",
  "tide-manifest": "inspection-report",
};

export function canAskFollowUp(followUp: FollowUp, discovered: ReadonlySet<ClueId>): boolean {
  return !discovered.has(followUp.testimony) && followUp.requires.every(id => discovered.has(id));
}
