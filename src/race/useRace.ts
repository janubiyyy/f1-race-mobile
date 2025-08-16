import { useMemo } from "react";
import { useRaceContext } from "./RaceContext";
import { formatTime, TRACK_LENGTH_M } from "./utils";

export const useRace = () => {
  const {
    drivers,
    status,
    elapsedSec,
    loadDrivers,
    startRace,
    resetRace,
    replay,
  } = useRaceContext();

  const standings = useMemo(() => {
    const finished = drivers
      .filter((d) => d.finishedAtSec !== undefined)
      .sort((a, b) => a.finishedAtSec! - b.finishedAtSec!);
    const running = drivers
      .filter((d) => d.finishedAtSec === undefined)
      .sort((a, b) => b.distanceM - a.distanceM);
    return [...finished, ...running].map((d, i) => ({
      rank: i + 1,
      name: d.full_name,
      driverNumber: d.driver_number,
      distanceM: Math.round(d.distanceM),
      speedKmh: Math.round(d.speedKmh),
      done: d.finishedAtSec !== undefined,
      time: d.finishedAtSec !== undefined ? formatTime(d.finishedAtSec) : "",
      progress: Math.min(100, Math.round((d.distanceM / TRACK_LENGTH_M) * 100)),
      pit: d.isInPit,
    }));
  }, [drivers]);

  return {
    drivers,
    status,
    elapsedSec,
    standings,
    loadDrivers,
    startRace,
    resetRace,
    replay,
  };
};
