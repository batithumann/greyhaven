import Phaser from "phaser";
import { useEffect, useRef } from "react";
import type { GameSnapshot, TownSnapshot } from "../app/App";
import { GameSession } from "./GameSession";
import { JourneyScene } from "./scenes/JourneyScene";
import { TownScene } from "./scenes/TownScene";

type Props = { onSnapshot: (snapshot: GameSnapshot) => void };

export default function PhaserGame({ onSnapshot }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const callbackRef = useRef(onSnapshot);
  callbackRef.current = onSnapshot;

  useEffect(() => {
    if (!hostRef.current) return;

    const session = new GameSession();
    let townSnapshot: TownSnapshot | undefined;
    let publishedMinute = session.clock.totalMinutes;

    const publish = () => {
      if (!townSnapshot) return;
      publishedMinute = session.clock.totalMinutes;
      callbackRef.current({ ...townSnapshot, worldMinute: publishedMinute });
    };

    const report = (snapshot: TownSnapshot) => {
      townSnapshot = snapshot;
      publish();
    };

    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: hostRef.current,
      width: 320,
      height: 200,
      backgroundColor: "#71836b",
      pixelArt: true,
      roundPixels: true,
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        width: 320,
        height: 200,
      },
      physics: {
        default: "arcade",
        arcade: { debug: false },
      },
      callbacks: {
        preBoot: (booting) => {
          booting.registry.set("session", session);
          booting.registry.set("report", report);
        },
      },
      scene: [TownScene, JourneyScene],
    });

    const advanceClock = () => {
      session.advanceRealTime(game.loop.rawDelta);
      if (session.clock.totalMinutes !== publishedMinute) publish();
    };
    game.events.on(Phaser.Core.Events.PRE_STEP, advanceClock);

    return () => {
      game.events.off(Phaser.Core.Events.PRE_STEP, advanceClock);
      game.destroy(true);
    };
  }, []);

  return <div className="phaser-host" ref={hostRef} />;
}
