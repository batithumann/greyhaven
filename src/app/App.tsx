import { useCallback, useState } from 'react';
import PhaserGame from '../game/PhaserGame';
import type { WorldTime } from '../domain/worldClock';

export type TownSnapshot = { inventory: string[]; message: string; dialogue: string | null };
export type GameSnapshot = TownSnapshot & { worldTime: WorldTime };

function formatClock({ day, hour, minute }: WorldTime): string {
  return `Day ${day} · ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export default function App() {
  const [snapshot, setSnapshot] = useState<TownSnapshot & { worldTime: WorldTime | null }>({
    inventory: [],
    message: 'Welcome to Greyhaven. Explore the town.',
    dialogue: null,
    worldTime: null,
  });

  const handleSnapshot = useCallback((next: GameSnapshot) => setSnapshot(next), []);

  return (
    <main className="app-shell">
      <header className="topbar">
        <div><span className="eyebrow">FIELD OFFICE · NORTH DISTRICT</span><h1>GREYHAVEN</h1></div>
        {snapshot.worldTime && (
          <div className="world-clock" role="group" aria-label="World time">
            {formatClock(snapshot.worldTime)}
          </div>
        )}
      </header>
      <section className="game-layout">
        <div className="game-frame">
          <div className="game-view">
            <PhaserGame onSnapshot={handleSnapshot} />
            {snapshot.dialogue !== null && (
              <div className="dialogue-box" role="status">
                <p>{snapshot.dialogue}</p>
                <span><kbd>E</kbd> Close</span>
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
