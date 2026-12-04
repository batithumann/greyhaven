import { eastwickToNorthbridge, greyhavenToNorthbridge, northbridgeToEastwick, northbridgeToGreyhaven } from "../domain/railway";
import type { BoardClueId, FollowUpId } from "../domain/mystery";

export type TownBuilding = {
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  ticketOffice?: boolean;
};

export type TownLayout = {
  id: string;
  name: string;
  eyebrow: string;
  leadTitle: string;
  welcome: string;
  width: number;
  height: number;
  spawn: { x: number; y: number };
  arrivalSpawn: { x: number; y: number };
  roads: {
    horizontal: { y: number; height: number };
    vertical: { x: number; width: number };
  };
  buildings: TownBuilding[];
  trees: { x: number; y: number }[];
  people: { x: number; y: number; name: string; text: string; followUpId?: FollowUpId }[];
  boards: {
    x: number;
    y: number;
    text: string;
    clueId?: BoardClueId;
    marker?: string;
    lockedText?: string;
  }[];
  timetables: { x: number; y: number; routeId: string }[];
  platforms: { x: number; y: number; routeId: string }[];
  items: { x: number; y: number; id: string; label: string }[];
  river?: { y: number; height: number };
};

const greyhaven: TownLayout = {
  id: "greyhaven",
  name: "Greyhaven",
  eyebrow: "FIELD OFFICE · NORTH DISTRICT",
  leadTitle: "The quiet town",
  welcome: "Welcome to Greyhaven. Find the noticeboard or speak with Mara.",
  width: 640,
  height: 416,
  spawn: { x: 160, y: 205 },
  arrivalSpawn: { x: 425, y: 184 },
  roads: {
    horizontal: { y: 190, height: 42 },
    vertical: { x: 292, width: 40 },
  },
  buildings: [
    { x: 115, y: 105, width: 48, height: 40, label: "STORE" },
    { x: 260, y: 105, width: 48, height: 40, label: "TICKETS", ticketOffice: true },
    { x: 425, y: 105, width: 64, height: 44, label: "STATION" },
    { x: 110, y: 325, width: 48, height: 40, label: "INN" },
    { x: 455, y: 325, width: 64, height: 40, label: "DEPOT" },
  ],
  trees: [
    { x: 40, y: 55 },
    { x: 185, y: 55 },
    { x: 355, y: 60 },
    { x: 560, y: 115 },
    { x: 45, y: 285 },
    { x: 285, y: 365 },
    { x: 560, y: 365 },
  ],
  people: [
    {
      x: 210,
      y: 184,
      name: "Mara",
      followUpId: "night-relief",
      text: "Mara: Trains still run, but fewer people are getting off than getting on.",
    },
  ],
  boards: [
    {
      x: 265,
      y: 185,
      text: "NOTICE: Report unusual lights along the Northbridge line. Check the station log in Northbridge.",
    },
    {
      x: 455,
      y: 362,
      marker: "KEYS",
      clueId: "depot-key-register",
      lockedText: "DEPOT KEY REGISTER: The entries are sorted by signal box. Which key should you look for?",
      text: "EASTWICK SPARE KEY: Signed out at 01:45 by “Night Relief.” The duty roster lists no relief shift that night.",
    },
    {
      x: 518,
      y: 348,
      marker: "RUN LOG",
      clueId: "inspection-report",
      lockedText: "DEPOT RUN LOG: The reports are filed by train and date. Which run should you look for?",
      text: "E. VENN, LINE INSPECTOR — I took the old coach to Eastwick after a washout report. I signed out the spare key as Night Relief and signaled by hand. The bridge was closed before the first passenger train.",
    },
  ],
  timetables: [{ x: 330, y: 185, routeId: greyhavenToNorthbridge.id }],
  platforms: [{ x: 425, y: 164, routeId: greyhavenToNorthbridge.id }],
  items: [
    { x: 115, y: 245, id: "notes", label: "Field notes" },
    { x: 500, y: 245, id: "token", label: "Brass token" },
  ],
};

const northbridge: TownLayout = {
  id: "northbridge",
  name: "Northbridge",
  eyebrow: "FIELD OFFICE · RIVER LINE",
  leadTitle: "The empty platform",
  welcome: "Northbridge is quieter than the timetable promised. The station log is posted outside.",
  width: 480,
  height: 320,
  spawn: { x: 240, y: 168 },
  arrivalSpawn: { x: 240, y: 168 },
  roads: {
    horizontal: { y: 148, height: 42 },
    vertical: { x: 220, width: 40 },
  },
  buildings: [
    { x: 80, y: 88, width: 48, height: 40, label: "MILL" },
    { x: 159, y: 88, width: 48, height: 40, label: "TICKETS", ticketOffice: true },
    { x: 240, y: 84, width: 64, height: 44, label: "STATION" },
    { x: 390, y: 88, width: 48, height: 40, label: "HALL" },
    { x: 90, y: 230, width: 48, height: 40, label: "HOUSE" },
  ],
  trees: [
    { x: 30, y: 50 },
    { x: 160, y: 48 },
    { x: 430, y: 52 },
    { x: 30, y: 170 },
    { x: 450, y: 175 },
    { x: 250, y: 250 },
  ],
  people: [],
  boards: [
    {
      x: 310,
      y: 168,
      text: "STATION LOG: 02:10 — pale lights over the east river. The signal came from Eastwick after its line closed. Ask the signal keeper.",
      clueId: "northbridge-station-log",
    },
  ],
  timetables: [
    { x: 175, y: 143, routeId: northbridgeToGreyhaven.id },
    { x: 402, y: 175, routeId: northbridgeToEastwick.id },
  ],
  platforms: [
    { x: 240, y: 142, routeId: northbridgeToGreyhaven.id },
    { x: 376, y: 142, routeId: northbridgeToEastwick.id },
  ],
  items: [],
  river: { y: 292, height: 28 },
};

const eastwick: TownLayout = {
  id: "eastwick",
  name: "Eastwick",
  eyebrow: "FIELD OFFICE · SIGNAL LINE",
  leadTitle: "The signal after dark",
  welcome: "Eastwick's signal box is east of the station. The keeper is still outside.",
  width: 416,
  height: 288,
  spawn: { x: 187, y: 161 },
  arrivalSpawn: { x: 187, y: 161 },
  roads: {
    horizontal: { y: 148, height: 36 },
    vertical: { x: 300, width: 32 },
  },
  buildings: [
    { x: 91, y: 84, width: 48, height: 40, label: "TICKETS", ticketOffice: true },
    { x: 187, y: 81, width: 64, height: 44, label: "STATION" },
    { x: 316, y: 78, width: 56, height: 48, label: "SIGNAL" },
    { x: 106, y: 226, width: 48, height: 36, label: "WORKSHOP" },
  ],
  trees: [
    { x: 39, y: 60 },
    { x: 247, y: 57 },
    { x: 383, y: 56 },
    { x: 43, y: 212 },
    { x: 231, y: 233 },
    { x: 371, y: 224 },
  ],
  people: [
    {
      x: 307,
      y: 130,
      name: "Iona",
      followUpId: "signal",
      text: "Iona: Three flashes means a train wants the line cleared. I saw them at 02:10. Our signal lamp had already been taken off its post.",
    },
  ],
  boards: [
    {
      x: 345,
      y: 159,
      text: "MAINTENANCE LOG: Eastwick signal lamp removed at 23:40. No overnight services authorized.",
      clueId: "eastwick-maintenance-log",
    },
  ],
  timetables: [{ x: 141, y: 150, routeId: eastwickToNorthbridge.id }],
  platforms: [{ x: 187, y: 137, routeId: eastwickToNorthbridge.id }],
  items: [],
};

const towns: Record<string, TownLayout> = { greyhaven, northbridge, eastwick };

export function getTown(id: string): TownLayout {
  const town = towns[id];
  if (!town) throw new Error(`Unknown town: ${id}`);
  return town;
}
