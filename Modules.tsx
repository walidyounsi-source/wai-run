import { useState } from "react";
import {
  trends,
  bestEffort,
  distance,
  activity,
  add,
  coach,
  download,
  duplicate,
  combinePhoneImport,
  running,
  sum,
  type Run,
  type State,
  type Slot,
} from "./sport.ts";
import { Guide } from "./Guide";
import { pace } from "./vault";
export type Props = {
  d: State;
  today: string;
  save: (patch: Partial<State>) => Promise<boolean>;
  feedback: () => void;
};
const fmt = (n: number) => Number(n.toFixed(2)).toLocaleString("fr-FR");
const label = (s: string) =>
  new Date(s + "T12:00").toLocaleDateString("fr", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
export function ics(slots: Slot[], hour: string, alarm: number) {
  const rows = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//WAi RUN//FR"];
  for (const s of slots) {
    const date = s.day.replaceAll("-", "");
    rows.push(
      "BEGIN:VEVENT",
      "UID:" + date + "-" + hour.replace(":", "") + "@wai.run",
      "DTSTAMP:" +
        new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) +
        "Z",
      "DTSTART:" + date + "T" + hour.replace(":", "") + "00",
      "DURATION:PT" + (s.minutes || 5) + "M",
      "SUMMARY:" + s.title.replace(/[\\,;]/g, "\\$&").replace(/[\r\n]/g, ""),
      "BEGIN:VALARM",
      "TRIGGER:-PT" + alarm + "M",
      "ACTION:DISPLAY",
      "DESCRIPTION:WAi RUN",
      "END:VALARM",
      "END:VEVENT",
    );
  }
  download("wai.ics", [...rows, "END:VCALENDAR", ""].join("\r\n"));
}
export function Calendar({ d, today, save, feedback }: Props) {
  const [view, setView] = useState(7),
    [start, jump] = useState(today);
  const [day, pick] = useState(today),
    [hour, at] = useState("09:00");
  const end =
    d.goal > today
      ? Math.min(730, 1 + (Date.parse(d.goal) - Date.parse(today)) / 86400000)
      : 90;
  const all = coach(d, today, Math.max(end, 31));
  const visible = all.filter((s) =>
    view === 31
      ? s.day.slice(0, 7) === start.slice(0, 7)
      : s.day >= start && s.day < add(start, view),
  );
  const slot = all.find((s) => s.day === day) || all[0];
  const options = [
    "Repos",
    "Indisponible",
    "Course / marche",
    "Endurance facile",
    "Fractionné",
    "Seuil",
    "VMA",
    "Sortie longue",
    "Renforcement",
    "Mobilité",
    "Vélo",
    "Pilates",
    "Boxing",
    "Autre",
  ];
  return (
    <>
      <section>
        <h3>Mon calendrier</h3>
        <div className="row">
          {[1, 7, 31].map((n, i) => (
            <button
              key={n}
              className={view === n ? "chosen" : ""}
              onClick={() => setView(n)}
            >
              {["Jour", "Semaine", "Mois"][i]}
            </button>
          ))}
        </div>
        <input
          aria-label="Début"
          type="date"
          min={today}
          max={all.at(-1)?.day}
          value={start}
          onChange={(e) => {
            if (e.target.value) {
              jump(e.target.value);
              pick(e.target.value);
            }
          }}
        />
        <p>
          {d.returning
            ? "Reprise prioritaire"
            : d.goal && start >= add(d.goal, -10)
              ? "Allègement avant course"
              : "Base aérobie"}{" "}
          · Prévisions révisées après chaque bilan
        </p>
        {visible.map((s) => (
          <button
            key={s.day}
            className={"line " + (s.day === day ? "chosen" : "")}
            onClick={() => pick(s.day)}
          >
            {label(s.day)}{" "}
            <span>
              {s.title} {s.minutes || ""}
            </span>
          </button>
        ))}
        <h3>{label(slot.day)}</h3>
        <p>{slot.why}</p>
        <form
          key={day}
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget),
              to = String(f.get("to")),
              title = String(f.get("title"));
            if (
              to !== day &&
              d.slots[to] &&
              !confirm("Remplacer la séance existante ?")
            )
              return;
            const slots = {
              ...d.slots,
              [day]: { day, title: "Repos", minutes: 0 },
              [to]: {
                day: to,
                title,
                minutes: options.indexOf(title) < 2 ? 0 : Number(f.get("min")),
              },
            };
            save({ slots });
            pick(to);
            jump(to);
          }}
        >
          <label>
            Réservation manuelle
            <select
              name="title"
              defaultValue={d.slots[day]?.title || slot.title}
            >
              {options.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label>
            Durée (min)
            <input
              type="number"
              name="min"
              defaultValue={d.slots[day]?.minutes || slot.minutes || 15}
              min="5"
              max="240"
              required
            />
          </label>
          <label>
            Placer le
            <input
              type="date"
              name="to"
              min={today}
              max={all.at(-1)?.day}
              defaultValue={day}
              required
            />
          </label>
          <button className="secondary">Planifier ou déplacer</button>
        </form>
        <button
          onClick={() => {
            const slots = { ...d.slots };
            delete slots[day];
            save({
              slots,
              plan:
                d.plan.day === day
                  ? { day: "", title: "", minutes: 0 }
                  : d.plan,
            });
          }}
        >
          Revenir au coach
        </button>
        <details>
          <summary>Rappels calendrier</summary>
          <p>Export fixe des jours affichés. Alerte 15 minutes avant.</p>
          <input
            aria-label="Heure"
            type="time"
            value={hour}
            onChange={(e) => at(e.target.value)}
          />
          <button disabled={!hour} onClick={() => ics(visible, hour, 15)}>
            Exporter ICS
          </button>
        </details>
      </section>
      <div>
        <section>
          <h3>Coach et disponibilités</h3>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              save({
                cleared: f.has("cleared"),
                returning: f.has("returning"),
                days: f.getAll("days").map(Number),
                injury: String(f.get("injury")),
                ...Object.fromEntries(
                  ["limit", "max", "ftp", "baseline", "threshold", "vo2"].map(
                    (k) => [k, Number(f.get(k))],
                  ),
                ),
              });
            }}
          >
            <label>
              <input
                name="returning"
                type="checkbox"
                defaultChecked={d.returning}
              />{" "}
              Reprise après blessure
            </label>
            <label>
              <input
                name="cleared"
                type="checkbox"
                defaultChecked={d.cleared}
              />{" "}
              J’ai vérifié mes restrictions avec un professionnel et je peux
              suivre ce programme.
            </label>
            <label>
              Restrictions et antécédents (notes privées, non interprétées)
              <input name="injury" defaultValue={d.injury} />
            </label>
            <div className="week">
              {["D", "L", "M", "M", "J", "V", "S"].map((l, i) => (
                <label key={i}>
                  {l}
                  <input
                    type="checkbox"
                    name="days"
                    value={i}
                    defaultChecked={d.days.includes(i)}
                  />
                </label>
              ))}
            </div>
            {(
              ["limit", "max", "threshold", "baseline", "vo2", "ftp"] as const
            ).map((k, i) => (
              <label key={k}>
                {
                  [
                    "Plafond course (min)",
                    "FC max (bpm)",
                    "Seuil (bpm)",
                    "VFC habituelle (ms)",
                    "VO₂max",
                    "Puissance au seuil (W)",
                  ][i]
                }
                <input
                  name={k}
                  type="number"
                  min={i ? 1 : 10}
                  max={i ? 1500 : 120}
                  required={!i}
                  defaultValue={d[k] || ""}
                />
              </label>
            ))}
            <button className="primary">Actualiser le plan</button>
          </form>
        </section>
        <section>
          <h3>Exercices guidés</h3>
          <Guide
            slot={slot}
            library
            feedback={feedback}
            restricted={d.returning || !all[0].minutes}
          />
        </section>
      </div>
    </>
  );
}
export function Importer({ d, save }: Props) {
  const [msg, set] = useState("");
  return (
    <details>
      <summary>Importer FIT, GPX ou TCX</summary>
      <p>
        Une activité horodatée par fichier. Les sports inconnus sont à classer.
      </p>
      <input
        type="file"
        multiple
        accept=".fit,.gpx,.tcx"
        onChange={async (e) => {
          const files = Array.from(e.target.files || []);
          e.target.value = "";
          const runs = [...d.runs];
          const changes: string[] = [];
          let skip = 0,
            errors = 0,
            enriched = 0;
          for (const file of files) {
            try {
              const r = await activity(file);
              const label = `${r.day} · ${r.source} · ${fmt(r.km)} km`;
              const existing = runs.findIndex((x) => duplicate(r, x));
              if (existing < 0) {
                runs.push(r);
                changes.push(label);
              } else {
                const recorded = runs[existing];
                const combined =
                  combinePhoneImport(recorded, r) ??
                  (recorded.source === "Garmin Connect" && r.source === "FIT"
                    ? {
                        ...recorded,
                        ...r,
                        sport: r.sport === "Inconnu" ? recorded.sport : r.sport,
                        hr: r.hr ?? recorded.hr,
                        maxHr: r.maxHr ?? recorded.maxHr,
                        shoe: recorded.shoe,
                        rpe: recorded.rpe,
                      }
                    : null);
                if (combined) {
                  runs[existing] = combined;
                  enriched++;
                  changes.push(
                    `${label} · met à jour le run enregistré sur WAi RUN`,
                  );
                } else skip++;
              }
            } catch {
              errors++;
            }
          }
          if (
            changes.length &&
            !confirm(changes.join("\n") + "\nConfirmer cet import ?")
          )
            return;
          if (
            changes.length &&
            !(await save({
              runs: runs.sort((a, b) => b.day.localeCompare(a.day)),
            }))
          )
            return;
          set(
            runs.length -
              d.runs.length +
              " ajout(s), " +
              skip +
              " doublon(s), " +
              errors +
              " invalide(s)." +
              (enriched ? ` ${enriched} run(s) mis à jour.` : ""),
          );
        }}
      />
      <p role="status">{msg}</p>
    </details>
  );
}
function zones(r: Run, idx: number, base: number, cuts: number[]) {
  if (!base || !r.samples) return "Référence ou mesures absentes";
  const bins = Array(cuts.length + 1).fill(0);
  r.samples.slice(1).forEach(([t], i) => {
    const a = r.samples![i],
      dt = t - a[0];
    if (dt > 0 && dt <= 15 && a[idx] > 0)
      bins[cuts.filter((c) => a[idx] >= base * c).length] += dt;
  });
  return sum(bins)
    ? bins.map((v, i) => "Z" + (i + 1) + " " + fmt(v / 60) + " min").join(" · ")
    : "Mesures absentes";
}
export function Stats({ d, today, save }: Props) {
  const runs = d.runs.filter(running),
    [first, a] = useState(0),
    [second, b] = useState(1);
  const shoes = Array.from(new Set(runs.map((r) => r.shoe).filter(Boolean)));
  const weeks = [0, 1, 2, 3].map((i) => add(today, -7 * i));
  const best = runs
    .filter((r) => r.km >= 1)
    .sort((a, b) => a.min / a.km - b.min / b.km)[0];
  return (
    <section>
      <h3>Bilans</h3>
      {[...weeks, today.slice(0, 7) + "-01"].map((end, i) => {
        const start = i === 4 ? end : add(end, -6);
        const list = d.runs.filter(
          (r) => r.day >= start && r.day <= (i === 4 ? today : end),
        );
        return (
          <p key={i}>
            {i === 4 ? "Ce mois" : label(start) + " – " + label(end)} ·{" "}
            {fmt(sum(list.filter(running).map((r) => r.km)))} km de course ·{" "}
            {fmt(sum(list.map((r) => r.min)))} min tous sports · charge{" "}
            {list.length && list.every((r) => r.rpe)
              ? fmt(sum(list.map((r) => r.min * r.rpe!)))
              : "RPE manquant"}
          </p>
        );
      })}
      {best && (
        <p>
          Meilleure allure moyenne (≥ 1 km) · {pace(best.km, best.min)} /km le{" "}
          {label(best.day)}
        </p>
      )}
      {shoes.map((s) => (
        <p key={s}>
          {s} · {fmt(sum(runs.filter((r) => r.shoe === s).map((r) => r.km)))} km
        </p>
      ))}
      <details>
        <summary>Tendances de course</summary>
        {trends(d, today).map((t) => (
          <p key={t.days}>
            {t.days} jours · {t.count} sorties · {fmt(t.km)} km ·{" "}
            {t.km ? pace(t.km, t.min) + " /km" : "—"} · FC moyenne par sortie{" "}
            {t.bpm.length
              ? Math.round(sum(t.bpm) / t.bpm.length) + " bpm"
              : "—"}
          </p>
        ))}
      </details>
      <details>
        <summary>Journal des sensations</summary>
        {Object.entries(d.feel)
          .sort()
          .reverse()
          .map(([day, f]) => (
            <p key={day}>
              {label(day)} · {f} · {d.checks[day]?.[3]}
            </p>
          ))}
        <button
          onClick={() =>
            download(
              "journal.json",
              JSON.stringify({
                sensations: d.feel,
                observations: d.checks,
                colonnes: ["sommeil", "VFC", "fatigue", "notes", "FC repos"],
              }),
            )
          }
        >
          Exporter le journal en clair
        </button>
      </details>
      <button
        onClick={() =>
          download(
            "activites.json",
            JSON.stringify({ runs: d.runs, trends: trends(d, today) }),
          )
        }
      >
        Exporter les activités et GPS en clair
      </button>
      <details>
        <summary>Meilleurs efforts chronométrés</summary>
        <small>
          Estimations par interpolation des relevés de distance. Temps écoulé,
          pauses comprises.
        </small>
        {[400, 1000, 5000, 10000, 21097.5].map((m) => {
          const best = runs
            .map((r) => ({ day: r.day, time: bestEffort(r.samples || [], m) }))
            .filter((x) => x.time !== null)
            .sort((a, b) => a.time! - b.time!)[0];
          return (
            <p key={m}>
              {fmt(m)} m ·{" "}
              {best
                ? pace(1, best.time! / 60) + " le " + label(best.day)
                : "Relevés insuffisants"}
            </p>
          );
        })}
      </details>
      <h3>Comparer deux activités</h3>
      {[first, second].map((index, i) => {
        const r = d.runs[index];
        if (!r) return null;
        return (
          <div key={i}>
            <select
              aria-label={"Activité " + (i + 1)}
              value={index}
              onChange={(e) => (i ? b : a)(+e.target.value)}
            >
              {d.runs.map((r, j) => (
                <option key={j} value={j}>
                  {label(r.day)} · {r.sport || "Course"} · {fmt(r.km)} km
                </option>
              ))}
            </select>
            <p>
              {r.source || "Saisie"} · {fmt(r.min)} min ·{" "}
              {r.km ? pace(r.km, r.min) + " /km" : "Distance absente"} ·{" "}
              {r.hr ?? "—"} bpm · {r.power ?? "—"} W · cadence{" "}
              {r.cadence ?? "—"} · D+ {r.ascent ?? "—"} m
            </p>
            <details>
              <summary>Zones, tours et équipement</summary>
              <p>FC · {zones(r, 1, d.max, [0.6, 0.7, 0.8, 0.9])}</p>
              <p>
                Puissance · {zones(r, 2, d.ftp, [0.55, 0.75, 0.9, 1.05, 1.2])}
              </p>
              {r.laps?.map(([km, min], j) => (
                <p key={j}>
                  Tour {j + 1} · {fmt(km)} km · {fmt(min)} min
                </p>
              ))}
              {running(r) && r.km >= 3 && (
                <p>
                  Projection 10 km si effort maximal ·{" "}
                  {fmt(r.min * (10 / r.km) ** 1.06)} min. Modèle de Riegel
                  indicatif, non adapté à la reprise.
                </p>
              )}
              <form
                key={index}
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  save({
                    runs: d.runs.map((x, j) =>
                      j === index
                        ? {
                            ...x,
                            sport: String(f.get("sport")),
                            shoe: String(f.get("shoe")),
                            rpe: Number(f.get("rpe")),
                          }
                        : x,
                    ),
                  });
                }}
              >
                <label>
                  Sport (Course pour le kilométrage)
                  <input
                    name="sport"
                    defaultValue={r.sport || "Course"}
                    required
                  />
                </label>
                <label>
                  Chaussures
                  <input name="shoe" defaultValue={r.shoe} />
                </label>
                <label>
                  Effort ressenti (1–10)
                  <input
                    name="rpe"
                    type="number"
                    min="1"
                    max="10"
                    defaultValue={r.rpe || ""}
                  />
                </label>
                <button>Enregistrer</button>
              </form>
              <button
                onClick={() => {
                  if (confirm("Supprimer cette activité ?")) {
                    save({ runs: d.runs.filter((x) => x !== r) });
                    a(0);
                    b(1);
                  }
                }}
              >
                Supprimer cette activité
              </button>
            </details>
          </div>
        );
      })}
    </section>
  );
}
export function Brief({
  d,
  today,
  slot,
}: {
  d: State;
  today: string;
  slot: Slot;
}) {
  const recent = d.runs.filter(
    (r) => running(r) && r.day >= add(today, -28) && r.km > 0,
  );
  const km = sum(recent.map((r) => r.km)),
    min = sum(recent.map((r) => r.min));
  const expected = km && min ? (slot.minutes * km) / min : 0;
  const route = d.routes.find(
    (r) =>
      expected && Math.abs(distance(r.points) - expected) < expected * 0.15,
  );
  const hard = ["Seuil", "Fractionné", "VMA"].includes(slot.title);
  return (
    <details open>
      <summary>Avant de partir</summary>
      <p>
        {hard
          ? "Effort contrôlé, sans sprint. Respectez vos consignes individuelles."
          : "Aisance respiratoire, effort perçu 2–3/10. Alternative : repos."}{" "}
        {slot.title === "Renforcement"
          ? "Tapis et appui stable."
          : "Chaussures adaptées, eau selon la météo et la durée."}
      </p>
      {expected > 0 && !d.returning && slot.title !== "Renforcement" && (
        <p>
          Référence des 28 derniers jours · {pace(km, min)} /km. À cette
          moyenne, environ {fmt(expected)} km, sans objectif imposé.
        </p>
      )}
      <p>
        {route
          ? "Tracé de longueur proche : " +
            route.name +
            ". Vérifiez terrain et circulation."
          : "Choisissez une boucle plate avec possibilité de retour rapide."}{" "}
        Arrêtez en cas de douleur.
      </p>
    </details>
  );
}
