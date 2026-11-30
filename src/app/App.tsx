import { useCallback, useState } from 'react';
import PhaserGame from '../game/PhaserGame';
import { greyhavenRoutes, greyhavenToNorthbridge, nextDepartureMinute, type BoardingResult } from '../domain/railway';
import { worldTimeAt, type WorldTime } from '../domain/worldClock';

export type Dialogue =
  | { kind: 'text'; text: string }
  | { kind: 'timetable' }
  | { kind: 'platform'; result: BoardingResult };
export type TicketOfficeView = { selectedIndex: number; receipt: string };
export type TownSnapshot = {
  inventory: string[];
  message: string;
  dialogue: Dialogue | null;
  ticketOffice: TicketOfficeView | null;
};
export type GameSnapshot = TownSnapshot & { worldMinute: number };

function formatClock({ day, hour, minute }: WorldTime): string {
  return `Day ${day} · ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

function boardingMessage(result: BoardingResult): string {
  const { destination } = greyhavenToNorthbridge;
  switch (result.kind) {
    case 'waiting':
      return `Next boarding for ${destination} opens at ${formatClock(worldTimeAt(result.opensAt))}.`;
    case 'ticket-required':
      return `A ticket to ${destination} is required. Get a free ticket at the TICKETS building.`;
    case 'confirmed':
      return `Boarding confirmed for ${destination}. Departure ${formatClock(worldTimeAt(result.departure))}.`;
  }
}

export default function App() {
  const [snapshot, setSnapshot] = useState<TownSnapshot & { worldMinute: number | null }>({
    inventory: [],
    message: 'Welcome to Greyhaven. Explore the town.',
    dialogue: null,
    ticketOffice: null,
    worldMinute: null,
  });

  const handleSnapshot = useCallback((next: GameSnapshot) => setSnapshot(next), []);
  const { ticketOffice } = snapshot;
  const nextDeparture = snapshot.dialogue?.kind === 'timetable' && snapshot.worldMinute !== null
    ? nextDepartureMinute(greyhavenToNorthbridge, snapshot.worldMinute)
    : null;

  return (
    <main className="app-shell">
      <header className="topbar">
        <div><span className="eyebrow">FIELD OFFICE · NORTH DISTRICT</span><h1>GREYHAVEN</h1></div>
        {snapshot.worldMinute !== null && (
          <div className="world-clock" role="group" aria-label="World time">
            {formatClock(worldTimeAt(snapshot.worldMinute))}
          </div>
        )}
      </header>
      <section className="game-layout">
        <div className="game-frame">
          <div className="game-view">
            <PhaserGame onSnapshot={handleSnapshot} />
            {ticketOffice && (
              <section className="ticket-office" aria-labelledby="ticket-office-title">
                <h2 id="ticket-office-title">Ticket counter</h2>
                <ul className="ticket-destinations" aria-label="Destinations">
                  {greyhavenRoutes.map((route, index) => (
                    <li key={route.id} aria-current={index === ticketOffice.selectedIndex ? 'true' : undefined}>
                      <span>{route.destination}</span>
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
                {nextDeparture !== null && (
                  <p>
                    Next train to {greyhavenToNorthbridge.destination}
                    <br />
                    {formatClock(worldTimeAt(nextDeparture))}
                  </p>
                )}
                {snapshot.dialogue.kind === 'text' && <p>{snapshot.dialogue.text}</p>}
                {snapshot.dialogue.kind === 'platform' && <p>{boardingMessage(snapshot.dialogue.result)}</p>}
                <span><kbd>E</kbd> {snapshot.dialogue.kind === 'platform' && snapshot.dialogue.result.kind === 'confirmed'
                  ? 'Return to platform'
                  : 'Close'}</span>
              </div>
            )}
          </div>
        </div>
        <aside className="panel">
          <span className="eyebrow">CURRENT LEAD</span>
          <h2>The quiet town</h2>
          <p className="report">{snapshot.message}</p>
          <div className="rule" />
          <span className="eyebrow">FIELD INVENTORY</span>
          {snapshot.inventory.length === 0
            ? <p className="muted">Nothing collected yet.</p>
            : <ul>{snapshot.inventory.map((item, i) => <li key={`${item}-${i}`}>{item}</li>)}</ul>}
          <div className="rule" />
          <span className="eyebrow">CONTROLS</span>
          <p><kbd>W A S D</kbd> or <kbd>↑ ↓ ← →</kbd><br/>Move around town</p>
          <p><kbd>E</kbd><br/>Face someone or something to interact</p>
          <p className="muted small">A small prototype. Placeholder art is intentional.</p>
        </aside>
      </section>
      <footer>GREYHAVEN COUNTY · EST. 1994 <span>AN UNUSUALLY QUIET PLACE</span></footer>
    </main>
  );
}
