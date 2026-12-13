import { useEffect, useRef, useState } from "react";
import { elapsedLabel, recordPosition, type RunTrace } from "./run-tracking.ts";
import { local, type Run } from "./sport.ts";
import { pace } from "./vault.ts";

type Phase = "ready" | "running" | "paused" | "finished";

export function RunRecorder({
  saveRun,
  onStart,
}: {
  saveRun: (run: Run) => Promise<boolean>;
  onStart: () => void;
}) {
  const [phase, setPhase] = useState<Phase>("ready");
  const [gps, setGPS] = useState(true);
  const [seconds, setSeconds] = useState(0);
  const [km, setKm] = useState(0);
  const [gpsStatus, setGpsStatus] = useState("");
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const startedAt = useRef(0);
  const clock = useRef({ elapsedMs: 0, activeSince: null as number | null });
  const trace = useRef<RunTrace>({ km: 0, segments: [] });

  function readElapsed() {
    const { elapsedMs, activeSince } = clock.current;
    return (
      elapsedMs + (activeSince === null ? 0 : performance.now() - activeSince)
    );
  }

  function pause(next: "paused" | "finished") {
    clock.current = { elapsedMs: readElapsed(), activeSince: null };
    setSeconds(Math.floor(clock.current.elapsedMs / 1000));
    trace.current.last = undefined;
    setPhase(next);
  }

  function start() {
    if (!startedAt.current) {
      startedAt.current = Date.now();
      onStart();
    }
    clock.current.activeSince = performance.now();
    setPhase("running");
    setGpsStatus(gps ? "Recherche du signal GPS…" : "GPS désactivé");
  }

  useEffect(() => {
    if (phase !== "running") return;
    let active = true;
    let screenLock: WakeLockSentinel | undefined;
    void navigator.wakeLock
      ?.request("screen")
      .then((lock) => {
        if (active) screenLock = lock;
        else void lock.release().catch(() => {});
      })
      .catch(() => {});

    const refresh = () => setSeconds(Math.floor(readElapsed() / 1000));
    const timer = window.setInterval(refresh, 250);
    const visibility = () => {
      if (!document.hidden) return;
      pause("paused");
      setGpsStatus("Run mis en pause quand l’écran a quitté le premier plan.");
    };
    document.addEventListener("visibilitychange", visibility);

    const geolocation = navigator.geolocation;
    let watch: number | undefined;
    if (gps && geolocation) {
      watch = geolocation.watchPosition(
        (position) => {
          if (!active || clock.current.activeSince === null) return;
          if (recordPosition(trace.current, position)) {
            setKm(trace.current.km);
            setGpsStatus("Signal GPS reçu");
          } else {
            setGpsStatus("Signal GPS imprécis");
          }
        },
        (error) => {
          if (!active || clock.current.activeSince === null) return;
          trace.current.last = undefined;
          setGpsStatus(
            error.code === 1
              ? "Localisation refusée. Le chrono continue."
              : "Signal GPS indisponible. Le chrono continue.",
          );
        },
        { enableHighAccuracy: true, maximumAge: 0, timeout: 15_000 },
      );
    } else if (gps) {
      setGpsStatus("GPS indisponible sur cet appareil. Le chrono continue.");
    }

    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", visibility);
      if (watch !== undefined) geolocation.clearWatch(watch);
      void screenLock?.release().catch(() => {});
    };
  }, [phase, gps]);

  async function save() {
    setSaving(true);
    setSaveError("");
    try {
      const start = startedAt.current;
      const trackSegments = trace.current.segments.filter(
        (segment) => segment.length >= 2,
      );
      if (
        !(await saveRun({
          start,
          day: local(new Date(start)),
          km: trace.current.km,
          min: clock.current.elapsedMs / 60_000,
          sport: "Course",
          source: trackSegments.length ? "GPS WAi RUN" : "Chrono WAi RUN",
          trackSegments,
        }))
      )
        setSaveError("Impossible d’enregistrer le run. Réessayez.");
    } finally {
      setSaving(false);
    }
  }

  const measured = km >= 0.001;
  return (
    <div data-guiding={phase === "running"} className="run-recorder">
      {phase === "ready" && (
        <label>
          <input
            type="checkbox"
            checked={gps}
            onChange={(event) => setGPS(event.target.checked)}
          />{" "}
          Utiliser le GPS
        </label>
      )}
      <div className="run-stats">
        <div>
          <small>Temps actif</small>
          <strong>{elapsedLabel(seconds)}</strong>
        </div>
        <div>
          <small>Distance GPS</small>
          <strong>{measured ? `${km.toFixed(2)} km` : "—"}</strong>
        </div>
        <div>
          <small>Allure moyenne</small>
          <strong>
            {km >= 0.02 && seconds > 0 ? `${pace(km, seconds / 60)} /km` : "—"}
          </strong>
        </div>
      </div>
      {gpsStatus && phase !== "finished" && <p role="status">{gpsStatus}</p>}
      {phase === "ready" && (
        <button className="primary" onClick={start}>
          Démarrer
        </button>
      )}
      {phase === "running" && (
        <div className="run-actions">
          <button className="primary" onClick={() => pause("paused")}>
            Mettre en pause
          </button>
          <button className="secondary" onClick={() => pause("finished")}>
            Terminer le run
          </button>
        </div>
      )}
      {phase === "paused" && (
        <div className="run-actions">
          <button className="primary" onClick={start}>
            Reprendre le run
          </button>
          <button className="secondary" onClick={() => pause("finished")}>
            Terminer le run
          </button>
        </div>
      )}
      {phase === "finished" && (
        <button className="primary" disabled={saving} onClick={save}>
          Enregistrer le run
        </button>
      )}
      {saveError && <p role="alert">{saveError}</p>}
      <p>
        Gardez WAi RUN au premier plan. La mise en arrière-plan met le chrono en
        pause. Le suivi GPS enregistre une distance estimée et ne mesure pas
        votre fréquence cardiaque.
      </p>
    </div>
  );
}
