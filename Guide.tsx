import { useEffect, useRef, useState } from "react";
import { download, workout, type Slot, type Stage } from "./sport.ts";
const moves = [
  [
    "Mobilité des chevilles",
    "Chevilles",
    "Avancez doucement le genou sans lever le talon.",
  ],
  [
    "Marche dynamique",
    "Hanches",
    "Levez alternativement chaque genou, dos droit.",
  ],
  [
    "Balancement de jambe",
    "Hanches",
    "Appui stable, accompagnez la jambe sans élan forcé.",
  ],
  [
    "Montées de genoux",
    "Fléchisseurs de hanche",
    "Montez un genou, reposez le pied puis alternez sans saut.",
  ],
  [
    "Talons-fesses",
    "Ischio-jambiers",
    "Fléchissez le genou sans cambrer le dos.",
  ],
  [
    "Squat",
    "Cuisses et fessiers",
    "Reculez les hanches, pieds à plat, genoux dans l’axe des pieds.",
  ],
  [
    "Fente arrière",
    "Cuisses",
    "Reculez un pied, pliez les genoux puis revenez. Gardez le bassin stable.",
  ],
  [
    "Mollets debout",
    "Mollets",
    "Montez sur la pointe des pieds et redescendez lentement.",
  ],
  [
    "Mollets fléchis",
    "Soléaire",
    "Gardez les genoux légèrement pliés et soulevez les talons.",
  ],
  [
    "Relevés de pointes",
    "Tibial antérieur",
    "Talons au sol, levez les pointes sans basculer.",
  ],
  [
    "Équilibre unipodal",
    "Pied et hanche",
    "Maintenez le bassin horizontal, puis changez de côté.",
  ],
  [
    "Marche lente",
    "Corps entier",
    "Petits pas souples pour laisser redescendre le souffle.",
  ],
  [
    "Mobilité des hanches",
    "Hanches",
    "Charnière de hanche lente, gardez le dos neutre.",
  ],
  [
    "Respiration",
    "Diaphragme",
    "Inspirez en levant les bras. Expirez en les abaissant sans bloquer le souffle.",
  ],
  [
    "Étirement du mollet",
    "Mollets",
    "Pied arrière à plat, avancez doucement le bassin sans rebond.",
  ],
  [
    "Pont fessier",
    "Fessiers",
    "Sur le dos, pieds à plat, soulevez le bassin sans creuser les lombaires.",
  ],
  [
    "Gainage frontal",
    "Tronc",
    "Depuis les genoux, alignez épaules, hanches et chevilles sur les avant-bras. Respirez.",
  ],
  [
    "Bird dog",
    "Tronc et fessiers",
    "À quatre pattes, allongez le bras et la jambe opposée sans tourner le bassin.",
  ],
];
type XY = [number, number];
function Figure({ id }: { id: number }) {
  const [paused, pause] = useState(
    matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [t, set] = useState(0);
  useEffect(() => {
    if (paused) return;
    const h = setInterval(() => set((x) => (x + 1) % 200), 40);
    return () => clearInterval(h);
  }, [paused]);
  const f = (1 - Math.cos((t * Math.PI) / 50)) / 2;
  const a =
    id === 5
      ? f
      : id === 6
        ? f * 0.8
        : id === 8
          ? 0.35
          : id === 0
            ? f * 0.45
            : 0;
  const up = [7, 8].includes(id) ? f * 8 : 0;
  let hip: XY = [95 - a * 20, 118 + a * 22 - up],
    neck: XY = [
      95 + a * 4 + (id === 12 ? f * 32 : 0),
      66 + a * 26 - up + (id === 12 ? 11 * f : 0),
    ];
  let head: XY = [neck[0] + 2, neck[1] - 14];
  let limbs: XY[][] = [];
  for (const front of [false, true]) {
    const k = front === t < 100 ? f : 0;
    const lift = [1, 3, 10, 11].includes(id)
      ? k * ([1, 11].includes(id) ? 0.42 : 1)
      : 0;
    const back = !front && [6, 14].includes(id) ? f : 0;
    const swing = id === 2 ? k : 0;
    const heel = id === 4 ? k : 0;
    const ankle: XY = [
      95 + (front ? 6 : -6) + lift * 25 + swing * 51 - heel * 35 - back * 46,
      190 - up - lift * 38 - swing * 22 - heel * 34,
    ];
    const knee: XY = [
      ankle[0] + a * 18 + back * 31 + heel * 35 + lift * 9 - swing * 25,
      155 + a * 11 - up - lift * 39 - swing * 11 + back * 10,
    ];
    const hand: XY = [
      neck[0] + (front ? 3 : -3) + a * 47 + (id === 13 ? f * 44 : 0),
      neck[1] + 47 - a * 46 - (id === 13 ? f * 70 : 0),
    ];
    limbs.push(
      [neck, hand],
      [hip, knee, ankle, [ankle[0] + 12, 194 - (id === 9 ? 10 * f : 0)]],
    );
  }
  if (id === 15) {
    hip = [101, 181 - 28 * f];
    neck = [51, 181];
    head = [35, 180];
    limbs = [
      [neck, [91, 187]],
      [hip, [135, 139], [151, 188], [164, 188]],
    ];
  }
  if (id === 16 || id === 17) {
    const plank = id === 16;
    neck = [145, plank ? 154 : 129];
    head = [162, neck[1]];
    hip = [86, plank ? 176 - 14 * f : 130];
    limbs = [
      [neck, [145, 189], [173, 189]],
      [hip, [81, 189], [38, 189]],
      [neck, [145 + 56 * (plank ? 0 : f), 189 - 60 * (plank ? 0 : f)]],
      [
        hip,
        [75 - 26 * f, 189 - (plank ? 14 : 59) * f],
        [32, 189 - (plank ? 0 : 59) * f],
      ],
    ];
  }
  return (
    <>
      <svg
        className="figure"
        viewBox="0 0 220 205"
        role="img"
        aria-label={moves[id][0]}
      >
        <path d="M12 196H208" stroke="currentColor" />
        {[...limbs, [hip, neck, head]].map((points, i) => (
          <polyline
            key={i}
            points={points.join(" ")}
            stroke={i < 2 ? "#819286" : "var(--green)"}
            fill="none"
            strokeWidth={11}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
        <circle cx={head[0]} cy={head[1]} r="11" fill="currentColor" />
      </svg>
      <div className="row">
        <button onClick={() => pause(!paused)}>
          {paused ? "Animer" : "Pause animation"}
        </button>
        <button
          onClick={() => {
            set(0);
            pause(false);
          }}
        >
          Revoir
        </button>
      </div>
    </>
  );
}
export function stages(slot: Slot): Stage[] {
  let left = slot.minutes * 60;
  const parts: Stage[] = [];
  function put(label: string, seconds: number) {
    const n = Math.min(seconds, left);
    if (n > 0) parts.push({ label, seconds: n });
    left -= n;
  }
  put("Marche facile", Math.min(300, left * 0.2));
  const end = left;
  if (slot.title === "Course / marche" || slot.title === "Fractionné") {
    while (left > 180) {
      put(
        slot.title === "Fractionné" ? "Effort contrôlé" : "Course facile",
        Math.min(120, left - 120),
      );
      put("Marche", 60);
    }
  } else put(slot.title, Math.max(0, end - 180));
  put("Marche lente", left);
  return parts;
}
export function Guide({
  slot,
  feedback,
  library = false,
  restricted = false,
  returning = false,
}: {
  slot: Slot;
  feedback: () => void;
  library?: boolean;
  restricted?: boolean;
  returning?: boolean;
}) {
  const [kind, choose] = useState(
    library
      ? "Échauffement"
      : slot.title === "Renforcement"
        ? "Renforcement"
        : "Séance",
  );
  const [duration, durationSet] = useState(
    !library && slot.title === "Renforcement" ? slot.minutes : 5,
  );
  const [voice, speak] = useState(false);
  const [elapsed, time] = useState(0),
    [running, run] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  const [selected, select] = useState(0);
  const ids =
    kind === "Renforcement"
      ? [5, 7, 9, 15, 17]
      : kind === "Retour au calme"
        ? returning
          ? [11, 13, 11, 13, 11]
          : [11, 12, 13, 14, 13]
        : returning
          ? [13, 11, 13, 11, 13]
          : [0, 1, 12, 2, 7];
  const steps =
    kind === "Séance"
      ? stages(slot)
      : Array.from({ length: duration }, (_, i) => [
          { label: moves[ids[i % 5]][0], seconds: 40 },
          { label: "Repos", seconds: 20 },
        ]).flat();
  let remain = elapsed;
  const index = steps.findIndex((s) => {
    if (remain < s.seconds) return true;
    remain -= s.seconds;
    return false;
  });
  const step = steps[index],
    active = elapsed > 0 || running;
  const move = active
    ? moves.findIndex((m) => m[0] === step?.label)
    : selected < 0
      ? ids[0]
      : selected;
  useEffect(() => {
    if (!running) return;
    const start = Date.now() - elapsed * 1000;
    const timer = setInterval(
      () => time(Math.floor((Date.now() - start) / 1000)),
      250,
    );
    return () => clearInterval(timer);
  }, [running]);
  useEffect(() => {
    if (!running) return;
    const ctx = audio.current;
    if (ctx) {
      const beep = ctx.createOscillator(),
        gain = ctx.createGain();
      gain.gain.value = 0.09;
      beep.connect(gain).connect(ctx.destination);
      beep.start();
      beep.stop(ctx.currentTime + 0.17);
    }
    if (voice && "speechSynthesis" in window) {
      const msg = new SpeechSynthesisUtterance(step?.label || "Terminé");
      msg.lang = "fr-FR";
      speechSynthesis.speak(msg);
    }
    if (!step) run(false);
  }, [index, running]);
  useEffect(
    () => () => {
      audio.current?.close();
      window.speechSynthesis?.cancel();
    },
    [],
  );
  return (
    <div className="guide" data-guiding={running}>
      {!active && (
        <>
          <select
            aria-label="Programme"
            value={kind}
            onChange={(e) => {
              choose(e.target.value);
              select(-1);
            }}
          >
            {!library && <option>Séance</option>}
            <option>Échauffement</option>
            {!returning && <option>Renforcement</option>}
            <option>Retour au calme</option>
          </select>
          {kind !== "Séance" ? (
            <>
              <select
                aria-label="Durée"
                value={duration}
                onChange={(e) => durationSet(+e.target.value)}
              >
                {[5, 10, 15].map((n) => (
                  <option key={n} value={n}>
                    {n} min
                  </option>
                ))}
              </select>
              <p>{ids.map((i) => moves[i][0]).join(" · ")}</p>
            </>
          ) : (
            <>
              <p>
                {steps.map((s) => s.label + " " + s.seconds + " s").join(" → ")}
              </p>
              <button
                className="secondary"
                onClick={() =>
                  download("wai.fit", new Uint8Array(workout(steps)))
                }
              >
                Exporter FIT
              </button>
            </>
          )}
          <label>
            <input
              type="checkbox"
              checked={voice}
              onChange={(e) => speak(e.target.checked)}
            />{" "}
            Instructions vocales
          </label>
        </>
      )}
      {active && step && (
        <>
          <h3>{step.label}</h3>
          <strong>{Math.ceil(step.seconds - remain)} s</strong>
          <p>Ensuite · {steps[index + 1]?.label || "Fin"}</p>
        </>
      )}
      {step && !restricted && (
        <button
          className="primary"
          onClick={() => {
            if (window.AudioContext) {
              audio.current ??= new AudioContext();
              audio.current.resume();
            }
            run(!running);
          }}
        >
          {running ? "Pause" : elapsed ? "Reprendre" : "Démarrer"}
        </button>
      )}
      {restricted && (
        <p>Guide suspendu pendant la reprise ou en attente du bilan.</p>
      )}
      {active && (
        <button
          onClick={() => {
            run(false);
            time(0);
          }}
        >
          Arrêter et réinitialiser
        </button>
      )}
      {!step && (
        <>
          <p>Retour au calme. Marchez doucement si cela reste confortable.</p>
          <button onClick={feedback}>Mes sensations</button>
        </>
      )}
      {!active && library && (
        <label>
          Choisir un exercice
          <select
            aria-label="Bibliothèque"
            value={move}
            onChange={(e) => select(+e.target.value)}
          >
            {moves.map(([name], i) => (
              <option key={name} value={i}>
                {name}
              </option>
            ))}
          </select>
        </label>
      )}
      {move >= 0 && (active || library) && (
        <>
          <Figure key={move} id={move} />
          <b>
            {moves[move][0]} · {moves[move][1]}
          </b>
          <p>
            {moves[move][2]} Réduisez l’amplitude si besoin. Sans matériel. 40 s
            à votre rythme, 20 s de repos, un à trois tours. Arrêtez en cas de
            douleur.
          </p>
        </>
      )}
      <small>
        Gardez cet écran ouvert. Aucun enregistrement automatique de sortie.
      </small>
    </div>
  );
}
