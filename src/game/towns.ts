import {
  blackReefToBrackwater,
  brackwaterToBlackReef,
  brackwaterToEastwick,
  eastwickToBrackwater,
  eastwickToNorthbridge,
  greyhavenToNorthbridge,
  northbridgeToEastwick,
  northbridgeToGreyhaven,
} from "../domain/railway";
import type { BoardClueId, FollowUpId } from "../domain/mystery";

export type TownBuilding = {
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  ticketOffice?: boolean;
  infoOffice?: boolean;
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
  items: { x: number; y: number; id: string; label: string; pickupId?: string }[];
  river?: { y: number; height: number };
  palette?: { grass: number; grassDark: number; path: number; pathDetail: number; wall: number; roof: number; roofDark: number };
  enemies?: { id: string; x: number; y: number; kind: "cultist" | "shade" }[];
  altar?: { x: number; y: number };
};

const platformY = 62;

const greyhaven: TownLayout = {
  id: "greyhaven",
  name: "Greyhaven",
  eyebrow: "FIELD OFFICE · NORTH DISTRICT",
  leadTitle: "The quiet town",
  welcome: "Welcome to Greyhaven. Find the noticeboard or speak with Mara.",
  width: 640,
  height: 416,
  spawn: { x: 160, y: 136 },
  arrivalSpawn: { x: 425, y: 78 },
  palette: { grass: 0x68786b, grassDark: 0x4c6055, path: 0xa89b80, pathDetail: 0x827762, wall: 0xc4ae86, roof: 0x665650, roofDark: 0x443c3b },
  roads: {
    horizontal: { y: 190, height: 42 },
    vertical: { x: 292, width: 40 },
  },
  buildings: [
    { x: 115, y: 105, width: 48, height: 40, label: "INFO", infoOffice: true },
    { x: 260, y: 105, width: 48, height: 40, label: "TICKETS", ticketOffice: true },
    { x: 521, y: 105, width: 64, height: 44, label: "STATION" },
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
      text: "NOTICE: Unusual lights on the Northbridge line. Check the station log. The railway runs along the north edge of town.",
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
      text: "E. VENN: I closed the bridge after an emergency inspection. A crate of salt-black stone was already across. Its tag named Brackwater's tide office.",
    },
  ],
  timetables: [{ x: 330, y: 185, routeId: greyhavenToNorthbridge.id }],
  platforms: [{ x: 425, y: platformY, routeId: greyhavenToNorthbridge.id }],
  items: [
    { x: 115, y: 245, id: "notes", label: "Field notes" },
    { x: 500, y: 245, id: "token", label: "Brass token" },
    { x: 355, y: 222, id: "ward", label: "Ward stone" },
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
  arrivalSpawn: { x: 240, y: 78 },
  palette: { grass: 0x5d746f, grassDark: 0x405b56, path: 0x9d9b88, pathDetail: 0x797e72, wall: 0xb5b09a, roof: 0x506274, roofDark: 0x394655 },
  roads: {
    horizontal: { y: 148, height: 42 },
    vertical: { x: 220, width: 40 },
  },
  buildings: [
    { x: 80, y: 88, width: 48, height: 40, label: "MILL" },
    { x: 159, y: 88, width: 48, height: 40, label: "TICKETS", ticketOffice: true },
    { x: 294, y: 100, width: 60, height: 40, label: "STATION" },
    { x: 390, y: 226, width: 48, height: 40, label: "INFO", infoOffice: true },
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
    { x: 231, y: platformY, routeId: northbridgeToGreyhaven.id },
    { x: 378, y: platformY, routeId: northbridgeToEastwick.id },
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
  arrivalSpawn: { x: 176, y: 78 },
  palette: { grass: 0x72734d, grassDark: 0x565e40, path: 0xb2956f, pathDetail: 0x8e7355, wall: 0xc5a780, roof: 0x765343, roofDark: 0x503b37 },
  roads: {
    horizontal: { y: 148, height: 36 },
    vertical: { x: 300, width: 32 },
  },
  buildings: [
    { x: 91, y: 84, width: 48, height: 40, label: "TICKETS", ticketOffice: true },
    { x: 248, y: 100, width: 64, height: 40, label: "STATION" },
    { x: 331, y: 219, width: 56, height: 48, label: "SIGNAL" },
    { x: 106, y: 226, width: 48, height: 36, label: "INFO", infoOffice: true },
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
  timetables: [
    { x: 141, y: 150, routeId: eastwickToNorthbridge.id },
    { x: 351, y: 104, routeId: eastwickToBrackwater.id },
  ],
  platforms: [
    { x: 176, y: platformY, routeId: eastwickToNorthbridge.id },
    { x: 318, y: platformY, routeId: eastwickToBrackwater.id },
  ],
  items: [{ x: 277, y: 187, id: "ward", label: "Ward stone" }],
};

const brackwater: TownLayout = {
  id: "brackwater", name: "Brackwater", eyebrow: "FIELD OFFICE · TIDELANDS",
  leadTitle: "The salt-stained manifest",
  welcome: "The tide office is on the east side of the quay. Hooded figures watch the docks.",
  width: 480, height: 320,
  spawn: { x: 210, y: 78 }, arrivalSpawn: { x: 210, y: 78 },
  palette: { grass: 0x556e70, grassDark: 0x394e55, path: 0x96918c, pathDetail: 0x676a69, wall: 0xb4a9a0, roof: 0x50606c, roofDark: 0x36434b },
  roads: { horizontal: { y: 165, height: 36 }, vertical: { x: 210, width: 32 } },
  buildings: [
    { x: 114, y: 105, width: 50, height: 38, label: "TICKETS", ticketOffice: true },
    { x: 280, y: 105, width: 60, height: 40, label: "STATION" },
    { x: 377, y: 223, width: 72, height: 42, label: "TIDE OFFICE" },
    { x: 106, y: 230, width: 62, height: 42, label: "INFO", infoOffice: true },
  ],
  trees: [{ x: 50, y: 133 }, { x: 430, y: 145 }, { x: 180, y: 249 }],
  people: [],
  boards: [{
    x: 378, y: 256, marker: "TIDES", clueId: "tide-manifest",
    lockedText: "The tide office filed dozens of crates today. Which consignment should you look up?",
    text: "DROWNED STAR MANIFEST: Salt-black stones to the altar on Black Reef. At the turning tide, the Order will wake Cthulhu.",
  }],
  timetables: [
    { x: 182, y: 106, routeId: brackwaterToEastwick.id },
    { x: 381, y: 114, routeId: brackwaterToBlackReef.id },
  ],
  platforms: [
    { x: 210, y: platformY, routeId: brackwaterToEastwick.id },
    { x: 370, y: platformY, routeId: brackwaterToBlackReef.id },
  ],
  items: [{ x: 156, y: 177, id: "ward", label: "Ward stone" }],
  enemies: [{ x: 320, y: 175, id: "quay-cultist", kind: "cultist" }],
  river: { y: 292, height: 28 },
};

const blackReef: TownLayout = {
  id: "black-reef", name: "Black Reef", eyebrow: "FIELD OFFICE · OUTER COAST",
  leadTitle: "The Drowned Star",
  welcome: "The cult's altar lies south of the station. Keep two ward stones for the seal.",
  width: 400, height: 320,
  spawn: { x: 184, y: 78 }, arrivalSpawn: { x: 184, y: 78 },
  palette: { grass: 0x494f62, grassDark: 0x33394e, path: 0x807588, pathDetail: 0x5c526e, wall: 0xa9a0a1, roof: 0x61516d, roofDark: 0x40384e },
  roads: { horizontal: { y: 150, height: 34 }, vertical: { x: 175, width: 38 } },
  buildings: [
    { x: 91, y: 100, width: 50, height: 38, label: "TICKETS", ticketOffice: true },
    { x: 266, y: 103, width: 60, height: 40, label: "STATION" },
    { x: 93, y: 219, width: 54, height: 38, label: "RUINS" },
    { x: 330, y: 255, width: 48, height: 38, label: "INFO", infoOffice: true },
  ],
  trees: [{ x: 34, y: 150 }, { x: 342, y: 140 }, { x: 316, y: 221 }],
  people: [],
  boards: [{
    x: 160, y: 137, marker: "WARD",
    text: "Keep two ward stones for the altar. Face a cultist or shade and press E to banish it with one stone.",
  }],
  timetables: [{ x: 132, y: 102, routeId: blackReefToBrackwater.id }],
  platforms: [{ x: 184, y: platformY, routeId: blackReefToBrackwater.id }],
  items: [
    { x: 143, y: 186, id: "ward", label: "Ward stone", pickupId: "reef-ruins-ward" },
    { x: 261, y: 148, id: "ward", label: "Ward stone", pickupId: "reef-station-ward" },
  ],
  enemies: [
    { x: 241, y: 209, id: "altar-cultist", kind: "cultist" },
    { x: 145, y: 260, id: "altar-shade", kind: "shade" },
  ],
  altar: { x: 194, y: 263 },
  river: { y: 298, height: 22 },
};

const towns: Record<string, TownLayout> = { greyhaven, northbridge, eastwick, brackwater, "black-reef": blackReef };

export function getTown(id: string): TownLayout {
  const town = towns[id];
  if (!town) throw new Error(`Unknown town: ${id}`);
  return town;
}
