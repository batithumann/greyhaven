import { useCallback, useState } from 'react';
import PhaserGame from '../game/PhaserGame';
import { canAskFollowUp, clues, followUps, type ClueId, type FollowUpId } from '../domain/mystery';
import { boardingWindow, routeById, trainApproachProgress } from '../domain/railway';
import { formatClock } from '../domain/worldClock';
import { InfoOffice } from './InfoOffice';

export type Dialogue =
  | { kind: 'text'; text: string }
  | { kind: 'timetable'; routeId: string }
  | { kind: 'follow-up'; id: FollowUpId };
export type TicketOfficeView = {
  selectedIndex: number;
  receipt: string;
  destinations: { id: string; destination: string }[];
};
export type TownSnapshot = {
  inventory: string[];
  message: string;
  dialogue: Dialogue | null;
  ticketOffice: TicketOfficeView | null;
  infoOffice: 'menu' | 'map' | null;
  townId: string;
  notebook: readonly ClueId[];
  placeName: string;
  placeEyebrow: string;
  leadTitle: string;
};
export type GameSnapshot = TownSnapshot & { worldMinute: number };

export default function App() {
  const [snapshot, setSnapshot] = useState<TownSnapshot & { worldMinute: number | null }>({
    inventory: [],
    message: 'Welcome to Greyhaven. Explore the town.',
    dialogue: null,
    ticketOffice: null,
    infoOffice: null,
    townId: 'greyhaven',
    notebook: [],
    worldMinute: null,
    placeName: 'Greyhaven',
    placeEyebrow: 'FIELD OFFICE · NORTH DISTRICT',
    leadTitle: 'The quiet town',
  });

  const handleSnapshot = useCallback((next: GameSnapshot) => setSnapshot(next), []);
  const { ticketOffice } = snapshot;
  const discovered = new Set(snapshot.notebook);
  const nextFollowUp = Object.values(followUps).find(followUp => canAskFollowUp(followUp, discovered));
  const investigationComplete = discovered.has('ritual-sealed');
  const timetableRoute = snapshot.dialogue?.kind === 'timetable'
    ? routeById(snapshot.dialogue.routeId)
    : null;
  const boarding = timetableRoute && snapshot.worldMinute !== null
    ? boardingWindow(timetableRoute, snapshot.worldMinute)
    : null;
  const trainStopped = timetableRoute && snapshot.worldMinute !== null &&
    trainApproachProgress(timetableRoute, snapshot.worldMinute) === 1;

  return (
    <main className="app-shell">
      <header className="topbar">
        <div><span className="eyebrow">{snapshot.placeEyebrow}</span><h1>{snapshot.placeName.toUpperCase()}</h1></div>
        {snapshot.worldMinute !== null && (
          <div className="world-clock" role="group" aria-label="World time">
            {formatClock(snapshot.worldMinute)}
          </div>
        )}
      </header>
      <section className="game-layout">
        <div className="game-frame">
          <div className="game-view">
            <PhaserGame onSnapshot={handleSnapshot} />
            {snapshot.infoOffice && <InfoOffice page={snapshot.infoOffice} townId={snapshot.townId} />}
            {ticketOffice && (
              <section className="ticket-office" aria-labelledby="ticket-office-title">
                <h2 id="ticket-office-title">Ticket counter</h2>
                <ul className="ticket-destinations" aria-label="Destinations">
                  {ticketOffice.destinations.map((destination, index) => (
                    <li key={destination.id} aria-current={index === ticketOffice.selectedIndex ? 'true' : undefined}>
                      <span>{destination.destination}</span>
                      <span>Free</span>
                    </li>
                  ))}
                </ul>
                <p className="ticket-receipt" role="status">{ticketOffice.receipt}</p>
                <div className="ticket-controls">
                  <span><kbd>↑ ↓</kbd> <kbd>W S</kbd> Select</span>
                  <span><kbd>E</kbd> Confirm</span>
                  <span><kbd>Esc</kbd> Leave</span>
                </div>
              </section>
            )}
            {snapshot.dialogue !== null && (
              <div className="dialogue-box" role="status">
                {boarding && timetableRoute && (
                  <p>
                    Next train to {timetableRoute.destination}
                    <br />
                    {formatClock(boarding.departure)}
                    <br />
                    {boarding.isOpen
                      ? trainStopped
                        ? 'Boarding now. Walk up to the train with your ticket.'
                        : 'Train arriving. Board once it stops.'
                      : `Boarding opens ${formatClock(boarding.opensAt)}.`}
                  </p>
                )}
                {snapshot.dialogue.kind === 'text' && <p>{snapshot.dialogue.text}</p>}
                {snapshot.dialogue.kind === 'follow-up' ? (
                  <>
                    <p>{followUps[snapshot.dialogue.id].question}</p>
                    <span><kbd>E</kbd> Ask <kbd>Esc</kbd> Close</span>
                  </>
                ) : <span><kbd>E</kbd> Close</span>}
              </div>
            )}
          </div>
        </div>
        <aside className="panel">
          <span className="eyebrow">CURRENT LEAD</span>
          <h2>{snapshot.leadTitle}</h2>
          <p className="report" aria-live="polite">{snapshot.message}</p>
          <div className="rule" />
          <span className="eyebrow">FIELD INVENTORY</span>
          {snapshot.inventory.length === 0
            ? <p className="muted">Nothing collected yet.</p>
            : <ul>{snapshot.inventory.map((item, i) => <li key={`${item}-${i}`}>{item}</li>)}</ul>}
          <div className="rule" />
          <section className="field-notebook" aria-labelledby="field-notebook-title">
            <h3 className="eyebrow" id="field-notebook-title">FIELD NOTEBOOK</h3>
            {investigationComplete && <p className="investigation-complete" role="status">Summoning stopped</p>}
            {snapshot.notebook.length === 0 ? (
              <p className="muted">No clues recorded yet.</p>
            ) : (
              <ul>
                {snapshot.notebook.map(id => (
                  <li key={id}>
                    <strong>{clues[id].title}</strong>
                    <p>{clues[id].note}</p>
                  </li>
                ))}
              </ul>
            )}
            {nextFollowUp && <p>{nextFollowUp.hint}</p>}
            {discovered.has('mara-testimony') && !discovered.has('inspection-report') && (
              <p>Check the RUN LOG outside Greyhaven Depot.</p>
            )}
            {discovered.has('inspection-report') && !discovered.has('tide-manifest') && (
              <p>Travel through Northbridge and Eastwick to Brackwater. Check the tide office.</p>
            )}
            {discovered.has('tide-manifest') && !investigationComplete && (
              <p>Take the Black Reef train. Keep two ward stones to seal the altar.</p>
            )}
          </section>
          <div className="rule" />
          <span className="eyebrow">CONTROLS</span>
          <p><kbd>W A S D</kbd> or <kbd>↑ ↓ ← →</kbd><br/>Move around town</p>
          <p><kbd>E</kbd><br/>Interact with what you face. Use a ward stone on an enemy you face.</p>
          <p className="muted small">A small prototype. Placeholder art is intentional.</p>
        </aside>
      </section>
      <footer>GREYHAVEN COUNTY · EST. 1994 <span>AN UNUSUALLY QUIET PLACE</span></footer>
    </main>
  );
}
