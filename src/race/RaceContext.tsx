import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { LiveDriver, TRACK_LENGTH_M, kmhToMps, pickRandom } from "./utils";

type RaceState = {
  drivers: LiveDriver[];
  status: "idle" | "running" | "finished" | "replay";
  elapsedSec: number;
  history: Record<string, number[]>; // driver_number (stringified) -> array posisi per detik
};

type RaceContextType = RaceState & {
  loadDrivers: () => Promise<void>;
  startRace: () => void;
  resetRace: () => void;
  replay: () => void;
};

const RaceContext = createContext<RaceContextType | null>(null);

// Kompatibel RN/Web: tidak bentrok "Timer vs number"
type IntervalHandle = ReturnType<typeof setInterval>;

export const RaceProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [drivers, setDrivers] = useState<LiveDriver[]>([]);
  const [status, setStatus] = useState<RaceState["status"]>("idle");
  const [elapsedSec, setElapsedSec] = useState(0);
  const [history, setHistory] = useState<RaceState["history"]>({});

  const pollRef = useRef<IntervalHandle | null>(null);
  const tickRef = useRef<IntervalHandle | null>(null);
  const replayRef = useRef<IntervalHandle | null>(null);

  // Refs untuk hindari stale closure di dalam setInterval
  const driversRef = useRef<LiveDriver[]>([]);
  const secRef = useRef(0);
  useEffect(() => {
    driversRef.current = drivers;
  }, [drivers]);

  // Cleanup interval saat unmount
  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
      if (tickRef.current) clearInterval(tickRef.current);
      if (replayRef.current) clearInterval(replayRef.current);
    };
  }, []);

  const loadDrivers = async () => {
    const res = await fetch(
      "https://api.openf1.org/v1/drivers?session_key=latest"
    );
    const data = await res.json();

    const base = pickRandom(
      (data as any[]).map((d) => ({
        driver_number: Number(d.driver_number),
        full_name: String(d.full_name),
      })),
      3
    );

    const enriched: LiveDriver[] = base.map((d) => ({
      ...d,
      speedKmh: 0,
      distanceM: 0,
      isInPit: false,
      pitRemainingSec: 0,
    }));

    // Reset semua interval & state waktu muat ulang
    if (pollRef.current) clearInterval(pollRef.current);
    if (tickRef.current) clearInterval(tickRef.current);
    if (replayRef.current) clearInterval(replayRef.current);

    secRef.current = 0;
    setDrivers(enriched);
    setElapsedSec(0);
    setStatus("idle");
    setHistory({});
  };

  const fetchSpeed = async (driver_number: number): Promise<number> => {
    try {
      const url = `https://api.openf1.org/v1/car_data?session_key=latest&driver_number=${driver_number}`;
      const res = await fetch(url);
      const arr = await res.json();
      const last =
        Array.isArray(arr) && arr.length ? arr[arr.length - 1] : null;
      const sp = last?.speed;
      if (typeof sp === "number" && !Number.isNaN(sp)) return sp;
    } catch (_e) {
      // abaikan error dan gunakan fallback
    }
    // fallback random 150–350 km/h bila API belum ada data
    return Math.floor(150 + Math.random() * 200);
  };

  const doPitLogicEvery10s = (sec: number, list: LiveDriver[]) => {
    if (sec === 0 || sec % 10 !== 0) return list;
    return list.map((d) => {
      if (d.finishedAtSec !== undefined) return d;
      if (!d.isInPit && Math.random() < 0.1) {
        const pause = 3 + Math.floor(Math.random() * 3); // 3–5 detik
        return { ...d, isInPit: true, pitRemainingSec: pause, speedKmh: 0 };
      }
      return d;
    });
  };

  // Polling speed sekali (dipanggil tiap detik oleh interval)
  const pollSpeedsOnce = async () => {
    const snapshot = driversRef.current;
    const entries = await Promise.all(
      snapshot.map(async (d) => {
        if (d.finishedAtSec !== undefined || d.isInPit) {
          return [d.driver_number, 0] as const; // tetap 0 saat PIT/finish
        }
        const sp = await fetchSpeed(d.driver_number);
        return [d.driver_number, sp] as const;
      })
    );
    const speedMap = new Map<number, number>(entries);

    setDrivers((prev) =>
      prev.map((d) => {
        if (d.finishedAtSec !== undefined) return { ...d, speedKmh: 0 };
        if (d.isInPit) return { ...d, speedKmh: 0 };
        const sp = speedMap.get(d.driver_number) ?? d.speedKmh;
        return { ...d, speedKmh: sp };
      })
    );
  };

  const startRace = () => {
    if (!drivers.length) return;

    setStatus("running");
    secRef.current = 0;
    setElapsedSec(0);
    setHistory(() => {
      const init: Record<string, number[]> = {};
      drivers.forEach((d) => (init[String(d.driver_number)] = [0]));
      return init;
    });

    // Polling kecepatan tiap detik
    pollRef.current = setInterval(() => {
      void pollSpeedsOnce();
    }, 1000);

    // Tick simulasi tiap detik
    tickRef.current = setInterval(() => {
      secRef.current += 1;
      const sec = secRef.current;
      setElapsedSec(sec);

      setDrivers((prev) => {
        // pit chance setiap 10 detik
        let list = doPitLogicEvery10s(sec, prev);

        list = list.map((d) => {
          if (d.finishedAtSec !== undefined) return d;

          if (d.isInPit) {
            const remain = d.pitRemainingSec - 1;
            if (remain <= 0)
              return { ...d, isInPit: false, pitRemainingSec: 0, speedKmh: 0 };
            return { ...d, pitRemainingSec: remain, speedKmh: 0 };
          }

          const dist = d.distanceM + kmhToMps(d.speedKmh) * 1; // jarak per detik
          if (dist >= TRACK_LENGTH_M) {
            return {
              ...d,
              distanceM: TRACK_LENGTH_M,
              finishedAtSec: sec,
              speedKmh: 0,
            };
          }
          return { ...d, distanceM: dist };
        });

        // update history (pakai key string)
        setHistory((h) => {
          const next: Record<string, number[]> = { ...h };
          list.forEach((d) => {
            const key = String(d.driver_number);
            const arr = next[key] ?? [];
            arr.push(d.distanceM);
            next[key] = arr;
          });
          return next;
        });

        // selesai?
        const allDone = list.every((d) => d.finishedAtSec !== undefined);
        if (allDone) {
          if (pollRef.current) clearInterval(pollRef.current);
          if (tickRef.current) clearInterval(tickRef.current);
          setStatus("finished");
        }

        return list;
      });
    }, 1000);
  };

  const resetRace = () => {
    if (pollRef.current) clearInterval(pollRef.current);
    if (tickRef.current) clearInterval(tickRef.current);
    if (replayRef.current) clearInterval(replayRef.current);

    secRef.current = 0;
    setDrivers((prev) =>
      prev.map((d) => ({
        ...d,
        speedKmh: 0,
        distanceM: 0,
        finishedAtSec: undefined,
        isInPit: false,
        pitRemainingSec: 0,
      }))
    );
    setElapsedSec(0);
    setStatus("idle");
    setHistory({});
  };

  const replay = () => {
    if (status !== "finished" || !Object.keys(history).length) return;
    if (replayRef.current) clearInterval(replayRef.current);
    setStatus("replay");

    const maxLen = Math.max(...Object.values(history).map((arr) => arr.length));
    let idx = 0;

    replayRef.current = setInterval(() => {
      idx += 1;
      setDrivers((prev) =>
        prev.map((d) => {
          const key = String(d.driver_number);
          const track = history[key];
          const dist = track?.[Math.min(idx, (track?.length ?? 1) - 1)];
          return {
            ...d,
            distanceM: typeof dist === "number" ? dist : d.distanceM,
            speedKmh: 0,
          };
        })
      );
      if (idx >= maxLen - 1) {
        if (replayRef.current) clearInterval(replayRef.current);
        setStatus("finished");
      }
    }, 300); // replay dipercepat
  };

  const value = useMemo(
    () => ({
      drivers,
      status,
      elapsedSec,
      history,
      loadDrivers,
      startRace,
      resetRace,
      replay,
    }),
    [drivers, status, elapsedSec, history]
  );

  return <RaceContext.Provider value={value}>{children}</RaceContext.Provider>;
};

export const useRaceContext = () => {
  const ctx = useContext(RaceContext);
  if (!ctx) throw new Error("useRaceContext must be used within RaceProvider");
  return ctx;
};
