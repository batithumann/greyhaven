import Phaser from "phaser";
import { useEffect, useRef } from "react";
import type { GameSnapshot, TownSnapshot } from "../app/App";
import { WorldClock } from "../domain/worldClock";
import { TownScene } from "./scenes/TownScene";

type Props = { onSnapshot: (snapshot: GameSnapshot) => void };

export default function PhaserGame({ onSnapshot }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const callbackRef = useRef(onSnapshot);
  callbackRef.current = onSnapshot;

  useEffect(() => {
    if (!hostRef.current) return;

    const clock = new WorldClock(8 * 60);
    let townSnapshot: TownSnapshot | undefined;
    let publishedMinute = clock.totalMinutes;

    const publish = () => {
      if (!townSnapshot) return;
      publishedMinute = clock.totalMinutes;
      callbackRef.current({ ...townSnapshot, worldMinute: publishedMinute });
    };

    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: hostRef.current,

      // Low-resolution game world
      width: 320,
      height: 200,

      backgroundColor: "#71836b",

      // Crisp pixel-art rendering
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

      scene: [new TownScene(() => clock.totalMinutes, (snapshot) => {
        townSnapshot = snapshot;
        publish();
      })],
    });

    const advanceClock = () => {
      // Use the frame's elapsed time before Phaser smooths it for simulation.
      clock.advanceRealTime(game.loop.rawDelta);
      if (clock.totalMinutes !== publishedMinute) publish();
    };
    game.events.on(Phaser.Core.Events.PRE_STEP, advanceClock);

    return () => {
      game.events.off(Phaser.Core.Events.PRE_STEP, advanceClock);
      game.destroy(true);
    };
  }, []);

  return <div className="phaser-host" ref={hostRef} />;
}
