/// <reference types="vite/client" />
import { Reminder } from "./Reminder";
import { useState, useEffect, useRef, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import { get, update as atomic, del } from "idb-keyval";
import {
  Activity,
  CalendarDays,
  Map,
  ChartNoAxesColumn,
  UserRound,
  Sun,
  Moon,
  ArrowRight,
  ChevronRight,
  Clock3,
  HeartPulse,
  Flag,
  Smile,
  Ellipsis,
  X,
  Footprints,
  Watch,
  Lock,
  Plus,
  Timer,
  Play,
} from "lucide-react";
import { derive, open, seal, pace } from "./vault.ts";
import "./style.css";
const tabs = [
  "Aujourd’hui",
  "Entraînement",
  "Parcours",
  "Progression",
  "Profil",
];
const icons = [Activity, CalendarDays, Map, ChartNoAxesColumn, UserRound];
const date = (d = new Date()) => d.toLocaleDateString("sv-SE");
function shift(n: number) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return date(d);
}
const long = (s: string) =>
  new Date(s + "T12:00").toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
import { Brief } from "./Modules";
import {
  defaults,
  coach,
  duplicate,
  lastRecordedHeartRate,
  mergeGarminActivities,
  phoneRecording,
  running,
  type Run,
  type State,
  type Slot,
} from "./sport";
import { Calendar, Stats, Importer } from "./Modules";
import { Guide } from "./Guide";
import { GarminAccess } from "./Garmin";
import { RunRecorder } from "./RunRecorder";
import { Routes } from "./Routes";
import { backup, Restore } from "./Backup";
const empty = {
  ...defaults,
  name: "",
  race: "",
  goal: "",
  target: "",
  age: "",
  height: "",
  weight: "",
  watch: "",
  notes: "",
  feel: {} as Record<string, string>,
  runs: [] as Run[],
  plan: { day: "", title: "", minutes: 0 },
};
const demo: typeof empty = {
  ...empty,
  name: "Alex",
  race: "Semi de Paris",
  goal: shift(64),
  target: "115",
  plan: { day: date(), title: "Endurance fondamentale", minutes: 45 },
  runs: [2, 4, 6].map((n, i) => ({
    day: shift(-n),
    km: [8, 6.4, 10][i],
    min: [49, 40, 67][i],
  })),
};
const fields = {
  name: "Prénom",
  age: "Âge",
  height: "Taille (cm)",
  weight: "Poids (kg)",
  watch: "Montre",
  race: "Compétition",
  goal: "Date de course",
  target: "Objectif (minutes)",
  notes: "Autres références sportives",
};
const feelings = ["En forme", "Fatigue", "Douleur"];
function App() {
  const [notice, notify] = useState("");
  const [pendingRun, setPendingRun] = useState(false);
  const [page, go] = useState(0),
    [data, update] = useState(demo),
    [modal, show] = useState(""),
    [error, fail] = useState(""),
    [exists, found] = useState<boolean>(),
    [busy, wait] = useState(false);
  const [light, toggle] = useState(localStorage.theme === "light"),
    [offline, off] = useState(!navigator.onLine),
    [today, tick] = useState(date());
  const vault = useRef<{
    key: CryptoKey;
    revision: string;
    salt: Uint8Array<ArrayBuffer>;
  } | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const sample = !vault.current;
  function lock() {
    vault.current = null;
    update(demo);
    go(0);
    show("");
    fail("");
    setPendingRun(false);
  }

  function closeModal() {
    if (busy) return;
    if (pendingRun && !confirm("Quitter le chronomètre et abandonner ce run ?"))
      return;
    setPendingRun(false);
    show("");
  }
  useEffect(() => {
    get("user")
      .then((r) => found(!!r))
      .catch(() => fail("Stockage local inaccessible"));
    const refresh = () => {
      off(!navigator.onLine);
      tick(date());
    };
    let idle = Date.now();
    const reset = () => {
      idle = Date.now();
    };
    window.addEventListener("pointerdown", reset);
    window.addEventListener("keydown", reset);
    const timer = setInterval(() => {
      refresh();
      if (
        vault.current &&
        !document.querySelector("[data-guiding=true]") &&
        Date.now() - idle > 900000
      )
        lock();
    }, 30000);
    window.ononline = window.onoffline = refresh;
    let hidden = 0;
    document.onvisibilitychange = () => {
      if (document.hidden) hidden = Date.now();
      else if (Date.now() - hidden > 300000 && hidden) lock();
    };
    return () => {
      clearInterval(timer);
      window.removeEventListener("pointerdown", reset);
      window.removeEventListener("keydown", reset);
    };
  }, []);
  useEffect(() => {
    fail("");
    if (modal) dialog.current?.showModal();
    else dialog.current?.close();
  }, [modal]);
  function edit(title: string) {
    show(
      sample && title !== "Séance du jour"
        ? exists
          ? "Déverrouiller"
          : "Créer mon profil"
        : title,
    );
  }
  async function persist(
    value: Awaited<ReturnType<typeof seal>>,
    revision?: string,
  ) {
    await atomic<Awaited<ReturnType<typeof seal>>>("user", (current) => {
      if ((current ? String(current.iv) : undefined) !== revision)
        throw Error("Conflit");
      return value;
    });
    return String(value.iv);
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget)) as Record<
      string,
      string
    >;
    wait(true);
    fail("");
    try {
      const record = await get("user");
      const session = vault.current;
      if (session && (!record || session.revision !== String(record.iv)))
        throw Error();
      if (!session) {
        if (exists === undefined || !!record !== exists) throw Error();
        const salt = record?.salt ?? crypto.getRandomValues(new Uint8Array(16));
        const key = await derive(values.password, salt);
        const next = record
          ? await open(record, key)
          : { ...empty, name: values.name.trim() };
        const revision = record
          ? String(record.iv)
          : await persist(await seal(next, key, salt));
        vault.current = { key, salt, revision };
        found(true);
        update({ ...empty, ...next });
        go(0);
      } else if (modal === "Supprimer mon profil") {
        await del("user");
        found(false);
        lock();
      } else {
        let next = { ...data };
        if (modal === "Mes sensations") {
          next.feel = { ...data.feel, [today]: values.feel };
          next.checks = {
            ...data.checks,
            [today]: [
              values.sleep,
              values.hrv,
              values.fatigue,
              values.notes,
              values.resting,
            ],
          };
          if (values.feel === "Douleur") {
            next.painNow = true;
            next.painSince = today;
            next.cleared = false;
          } else if (values.reset) next.painNow = false;
        } else if (modal === "Planifier une séance")
          next.plan = {
            day: values.day,
            title: values.title,
            minutes: +values.minutes,
          };
        else if (modal === "Ajouter une sortie") {
          const run = { day: values.day, km: +values.km, min: +values.min };
          if (data.runs.some((r) => duplicate(r, run)))
            return fail("Sortie déjà enregistrée.");
          next.runs = [run, ...data.runs].sort((a, b) =>
            b.day.localeCompare(a.day),
          );
        } else next = { ...data, ...values };
        session.revision = await persist(
          await seal(next, session.key, session.salt),
          session.revision,
        );
        if (session !== vault.current) return;
        update({ ...empty, ...next });
      }
      show("");
    } catch {
      fail("Mot de passe incorrect ou stockage inaccessible.");
    } finally {
      wait(false);
    }
  }
  async function save(patch: Partial<State>) {
    const session = vault.current;
    if (!session || busy) return false;
    wait(true);
    try {
      const next = { ...data, ...patch };
      const sealed = await seal(next, session.key, session.salt);
      if (session !== vault.current) return false;
      session.revision = await persist(sealed, session.revision);
      if (session === vault.current) {
        update(next);
        notify("Modifications enregistrées");
        setTimeout(() => notify(""), 2200);
      }
      return session === vault.current;
    } catch {
      alert(
        "Échec de sauvegarde. Vérifiez le stockage ou rechargez après modification dans un autre onglet.",
      );
      return false;
    } finally {
      wait(false);
    }
  }
  const props = {
    d: data,
    today,
    save,
    feedback: () => edit("Mes sensations"),
  };
  const { runs, race, goal } = data;
  const heart = sample ? undefined : lastRecordedHeartRate(runs);
  const restingBpm = Number(data.checks[today]?.[4]);
  const plan: Slot = sample ? data.plan : coach(data, today, 1)[0];

  const feel = data.feel[today],
    rest = data.painNow || (feel && feel !== feelings[0]);
  const days = Array.from({ length: 7 }, (_, i) => shift(i - 6));
  const distances = days.map((day) =>
    runs.reduce((sum, r) => sum + (r.day === day && running(r) ? r.km : 0), 0),
  );
  const total = distances.reduce((a, b) => a + b, 0);
  const title = exists ? "Déverrouiller" : "Créer mon profil";
  const recovery =
    !sample && feel && !plan.minutes && !rest
      ? "Prudence · repos"
      : rest
        ? "Récupération recommandée"
        : feel
          ? "Ressenti favorable"
          : sample
            ? "Conditions favorables"
            : "Données insuffisantes";
  const planned = plan.day >= today;
  const training = (
    <section className="hero">
      <div className="tag">
        <Footprints size={17} />{" "}
        {planned && plan.day !== today ? long(plan.day) : "Séance du jour"}
      </div>
      <h2>{planned ? plan.title : "Journée libre"}</h2>
      <div className="row">
        {planned ? (
          <>
            <Clock3 />
            {plan.minutes ? plan.minutes + " min" : "Récupération"}{" "}
            {sample && (
              <>
                <i /> <HeartPulse /> Zone 2
              </>
            )}
          </>
        ) : (
          "Aucune séance planifiée"
        )}
      </div>
      <div className="row mt-auto">
        <button
          className="primary"
          onClick={() =>
            !sample && !plan.minutes
              ? props.feedback()
              : edit(planned ? "Séance du jour" : "Planifier une séance")
          }
        >
          {!sample && !plan.minutes
            ? "Faire le bilan"
            : planned
              ? "Voir la séance"
              : "Planifier"}{" "}
          <ArrowRight />
        </button>
        {planned && (
          <button
            className="round"
            aria-label="Modifier ou reporter"
            onClick={() =>
              sample ? edit("Planifier une séance") : (show(""), go(1))
            }
          >
            <Ellipsis />
          </button>
        )}
      </div>
    </section>
  );
  const history = (
    <section>
      <h3>Historique des sorties</h3>
      {!sample && <Importer {...props} />}
      {runs.map((r, i) => (
        <p key={i}>
          {long(r.day)} · {r.sport} ·{" "}
          {r.km || !phoneRecording(r)
            ? `${+r.km.toFixed(2)} km`
            : "Distance non mesurée"}{" "}
          · {+r.min.toFixed(2)} min · {r.km ? pace(r.km, r.min) + " /km" : "—"}
          {r.hr ? ` · ${r.hr} bpm` : ""}
        </p>
      ))}
      <button className="secondary" onClick={() => edit("Ajouter une sortie")}>
        <Plus />
        Ajouter une sortie
      </button>
    </section>
  );
  const chart = (
    <section>
      <button
        className="heading"
        onClick={() => (page === 3 ? edit("Ajouter une sortie") : go(3))}
      >
        Volume de course {page === 3 ? <Plus /> : <ChevronRight />}
      </button>
      <div className="row">
        <strong>
          {total.toLocaleString("fr-FR", { maximumFractionDigits: 2 })} km
        </strong>
        <small>7 derniers jours</small>
      </div>
      <div className="bars">
        {days.map((day, i) => (
          <div key={day} aria-label={long(day) + " " + distances[i] + " km"}>
            <b
              style={{
                height: 4 + (distances[i] * 66) / Math.max(1, ...distances),
              }}
            />
            {long(day).slice(0, 3)}
          </div>
        ))}
      </div>
    </section>
  );
  const profile = (
    <section>
      <h3>Profil {sample ? "de démonstration" : data.name}</h3>
      <p>Français · km · Heure de l’appareil</p>
      <button
        className="primary"
        disabled={exists === undefined}
        onClick={() => edit("Modifier le profil")}
      >
        {sample ? title : "Modifier le profil"} <ArrowRight />
      </button>
      <button className="secondary" onClick={() => show("Connexions")}>
        <Watch />
        Garmin Connect
      </button>
      {sample ? (
        <Restore />
      ) : (
        <>
          <Reminder />
          <button className="secondary" onClick={backup}>
            Sauvegarde chiffrée
          </button>
        </>
      )}
      {!sample && (
        <>
          <button className="secondary" onClick={lock}>
            <Lock />
            Verrouiller
          </button>
          <button
            className="secondary"
            onClick={() => show("Supprimer mon profil")}
          >
            Supprimer mon profil
          </button>
        </>
      )}
    </section>
  );
  return (
    <div className={light ? "app light" : "app"}>
      <header>
        <div className="wrap row">
          <div className="logo">
            <img src="/192.png" width="36" alt="" />
            WAi <span>RUN</span>
          </div>
          <nav>
            {tabs.map((t, i) => {
              const Icon = icons[i];
              return (
                <button
                  key={t}
                  aria-current={page === i ? "page" : undefined}
                  onClick={() => {
                    go(i);
                    scrollTo(0, 0);
                  }}
                >
                  <Icon />
                  {t}
                </button>
              );
            })}
          </nav>
          <button
            className="ml-auto"
            aria-label="Changer le thème"
            onClick={() => {
              localStorage.theme = light ? "dark" : "light";
              toggle(!light);
            }}
          >
            {light ? <Moon /> : <Sun />}
          </button>
          <button
            className="avatar"
            aria-label="Mon profil"
            onClick={() => go(4)}
          >
            {data.name.charAt(0).toUpperCase()}
          </button>
        </div>
      </header>
      <main className="wrap">
        {notice && (
          <div className="toast" role="status">
            {notice}
          </div>
        )}
        {offline && <p>Hors connexion</p>}
        <div className="intro">
          <div>
            <small className="capitalize">{long(today)}</small>
            <h1>
              {page ? tabs[page] : "Bonjour, " + data.name}
              <span>.</span>
            </h1>
          </div>
          {sample && (
            <button
              className="badge"
              onClick={() => edit(title)}
              disabled={exists === undefined}
            >
              Mode démo <ChevronRight size={16} />
            </button>
          )}
        </div>
        {(page === 0 || page === 1) && (
          <div className="run-actions dashboard-actions">
            <button
              className="primary"
              onClick={() => edit("Run libre")}
              disabled={exists === undefined}
            >
              <Timer /> Démarrer un run
            </button>
            <button
              className="secondary"
              onClick={() => show("Coaching et exercices")}
            >
              <Play /> Coaching et exercices
            </button>
          </div>
        )}
        <div className="gridbox">
          {page === 0 ? (
            <>
              <div>
                {training}
                {!sample && <p>{plan.why}</p>}
              </div>
              <section className="recovery">
                <h3>
                  <Activity />
                  Récupération
                </h3>
                <div
                  className="gauge"
                  style={
                    { "--value": sample ? "82%" : "0%" } as React.CSSProperties
                  }
                >
                  {sample ? (
                    <div>
                      82<small>/100</small>
                    </div>
                  ) : (
                    <Smile size={40} />
                  )}
                </div>
                <b>{recovery}</b>
                <button
                  className="secondary"
                  onClick={() => edit("Mes sensations")}
                >
                  <Smile />
                  Mes sensations
                  <ChevronRight className="ml-auto" />
                </button>
              </section>
              <section className="vitals">
                <h3>
                  <HeartPulse /> Fréquence cardiaque
                </h3>
                <div className="run-stats">
                  <div>
                    <small>Moyenne en activité</small>
                    <strong>{heart ? `${heart.bpm} bpm` : "—"}</strong>
                    <small>
                      {heart &&
                        `${long(heart.run.day)} · ${heart.run.source ?? "Activité enregistrée"}`}
                    </small>
                    {heart?.run.maxHr && (
                      <small>Maximum · {Math.round(heart.run.maxHr)} bpm</small>
                    )}
                  </div>
                  <div>
                    <small>Repos · Aujourd’hui</small>
                    <strong>
                      {restingBpm > 0 ? `${restingBpm} bpm` : "—"}
                    </strong>
                    {restingBpm > 0 && <small>Saisie personnelle</small>}
                  </div>
                </div>
                {!heart && (
                  <p>
                    Synchronisez Garmin ou importez une activité avec des
                    mesures cardiaques.
                  </p>
                )}
                <button
                  className="secondary"
                  onClick={() => show("Connexions")}
                >
                  <Watch /> Importer depuis Garmin
                </button>
                <button
                  className="secondary"
                  onClick={() => {
                    go(3);
                    scrollTo(0, 0);
                  }}
                >
                  Voir les activités et l’import <ChevronRight />
                </button>
              </section>
              {chart}
              <section className="race">
                <h3>
                  <Flag />
                  Objectif de course
                </h3>
                <h4>{race || "Aucun objectif"}</h4>
                {goal && (
                  <p>
                    {long(goal)} ·{" "}
                    {Math.round(
                      (Date.parse(goal) - Date.parse(today)) / 86400000,
                    )}{" "}
                    jours
                  </p>
                )}
                <button
                  className="heading"
                  onClick={() => edit("Modifier le profil")}
                >
                  {data.target ? data.target + " min" : "Définir un objectif"}
                  <ChevronRight />
                </button>
              </section>
              <button className="row muted" onClick={() => show("Connexions")}>
                <Watch />
                Garmin Connect
              </button>
            </>
          ) : page === 1 ? (
            <>
              {sample ? training : <Calendar {...props} />}
              {history}
            </>
          ) : page === 2 ? (
            sample ? (
              <section>
                <button onClick={() => edit(title)}>
                  Ouvrir mon profil pour accéder aux parcours
                </button>
              </section>
            ) : (
              <Routes {...props} />
            )
          ) : page === 3 ? (
            <>
              {chart}
              {!sample && <Stats {...props} />}
              {history}
            </>
          ) : (
            profile
          )}
        </div>
      </main>
      <dialog
        ref={dialog}
        onCancel={(e) => {
          e.preventDefault();
          closeModal();
        }}
      >
        <button
          className="float-right"
          disabled={busy}
          aria-label="Fermer"
          onClick={closeModal}
        >
          <X />
        </button>
        <h3>{modal}</h3>
        {modal === "Connexions" ? (
          <GarminAccess
            locked={sample}
            offline={offline}
            lastSync={data.lastGarminSync}
            importActivities={async (activities) => {
              const {
                runs: merged,
                added,
                updated,
              } = mergeGarminActivities(runs, activities);
              const saved = await save({
                runs: merged,
                lastGarminSync: new Date().toISOString(),
              });
              if (!saved)
                return "Les activités n’ont pas pu être enregistrées.";
              if (!activities.length)
                return "Garmin n’a renvoyé aucune activité récente.";
              return `${added} ajoutée(s), ${updated} mise(s) à jour, ${activities.length - added - updated} déjà enregistrée(s).`;
            }}
          />
        ) : modal === "Run libre" ? (
          <>
            {data.painNow && (
              <p>
                Vous avez signalé une douleur. Votre plan recommande le repos.
              </p>
            )}
            <RunRecorder
              onStart={() => setPendingRun(true)}
              saveRun={async (run) => {
                if (runs.some((existing) => existing.start === run.start))
                  return false;
                const recorded = await save({
                  runs: [run, ...runs].sort((a, b) =>
                    b.day.localeCompare(a.day),
                  ),
                });
                if (recorded) {
                  setPendingRun(false);
                  show("");
                  go(3);
                  scrollTo(0, 0);
                }
                return recorded;
              }}
            />
          </>
        ) : modal === "Coaching et exercices" ? (
          <>
            {!sample && (
              <p>
                {plan.title} · {plan.why}
              </p>
            )}
            <Guide
              slot={plan}
              library
              feedback={props.feedback}
              restricted={sample || data.returning || !plan.minutes}
              returning={data.returning}
            />
          </>
        ) : modal === "Séance du jour" ? (
          <>
            <p>
              {plan.title} ·{" "}
              {plan.minutes ? plan.minutes + " min" : "Récupération"}
            </p>
            <p>
              {sample
                ? "Exemple fictif · 10 min de marche, 30 min de course facile à une allure permettant de parler, 5 min de retour au calme. Objectif : travailler l’endurance."
                : rest
                  ? "Fatigue ou douleur déclarée. Privilégiez le repos."
                  : plan.why}
            </p>
            {!sample && plan.minutes > 0 && (
              <>
                <Brief {...props} slot={plan} />
                <Guide
                  slot={plan}
                  feedback={props.feedback}
                  returning={data.returning}
                />
              </>
            )}
            <button
              className="secondary"
              onClick={() =>
                sample ? edit("Planifier une séance") : (show(""), go(1))
              }
            >
              Modifier ou reporter
            </button>
          </>
        ) : (
          <form onSubmit={submit}>
            {sample ? (
              <>
                <p>
                  La démo utilise des données fictives. Votre profil sera
                  chiffré sur cet appareil uniquement. Sans mot de passe ou
                  après effacement du navigateur, vos données seront perdues.
                </p>
                {!exists && (
                  <label>
                    Prénom
                    <input required name="name" maxLength={32} />
                  </label>
                )}
                <label>
                  Mot de passe (12 caractères minimum)
                  <input
                    type="password"
                    autoComplete={exists ? "current-password" : "new-password"}
                    required
                    minLength={12}
                    name="password"
                  />
                </label>
              </>
            ) : modal === "Modifier le profil" ? (
              Object.entries(fields).map(([k, v]) => (
                <label key={k}>
                  {v}
                  <input
                    name={k}
                    defaultValue={String(data[k as keyof typeof fields])}
                    required={k === "name"}
                    maxLength={120}
                    type={
                      k === "goal"
                        ? "date"
                        : ["age", "weight", "height", "target"].includes(k)
                          ? "number"
                          : "text"
                    }
                    min={k === "goal" ? undefined : 1}
                    step="any"
                  />
                </label>
              ))
            ) : modal === "Mes sensations" ? (
              <>
                <p>
                  Ce ressenti ne constitue pas un avis médical. En cas de
                  douleur persistante, consultez un professionnel.
                </p>
                <select
                  aria-label="Ressenti"
                  name="feel"
                  defaultValue={feel || ""}
                  required
                >
                  <option disabled value="">
                    Choisir
                  </option>
                  {feelings.map((f) => (
                    <option key={f}>{f}</option>
                  ))}
                </select>
                {["sleep", "hrv", "fatigue", "notes", "resting"].map((k, i) => (
                  <label key={k}>
                    {
                      [
                        "Sommeil (h)",
                        "VFC (ms)",
                        "Fatigue sur 10",
                        "Douleur, localisation ou ressenti",
                        "FC au repos (bpm)",
                      ][i]
                    }
                    <input
                      name={k}
                      defaultValue={data.checks[today]?.[i]}
                      type={i === 3 ? "text" : "number"}
                      step="any"
                      min="0"
                      max={[24, 500, 10, undefined, 240][i]}
                    />
                  </label>
                ))}
                {data.painNow && (
                  <label>
                    <input name="reset" type="checkbox" /> Douleur résolue après
                    avis professionnel
                  </label>
                )}
              </>
            ) : modal === "Supprimer mon profil" ? (
              <p>Effacer définitivement toutes les données locales ?</p>
            ) : modal === "Planifier une séance" ? (
              <>
                <label>
                  Séance (remplace la précédente)
                  <input
                    name="title"
                    required
                    maxLength={50}
                    defaultValue={plan.title}
                  />
                </label>
                <label>
                  Date
                  <input
                    type="date"
                    name="day"
                    required
                    min={today}
                    defaultValue={planned ? plan.day : today}
                  />
                </label>
                <label>
                  Minutes
                  <input
                    type="number"
                    required
                    name="minutes"
                    min="1"
                    defaultValue={plan.minutes || 30}
                  />
                </label>
              </>
            ) : (
              <>
                <label>
                  Date
                  <input
                    name="day"
                    required
                    type="date"
                    max={today}
                    defaultValue={today}
                  />
                </label>
                <label>
                  Distance (km)
                  <input
                    name="km"
                    type="number"
                    min=".01"
                    step=".01"
                    required
                  />
                </label>
                <label>
                  Minutes
                  <input name="min" type="number" min="1" required />
                </label>
              </>
            )}
            <p role="alert">{error}</p>
            <button className="primary" disabled={busy}>
              {sample
                ? title
                : modal === "Supprimer mon profil"
                  ? "Supprimer"
                  : "Enregistrer"}
            </button>
          </form>
        )}
      </dialog>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
if ("serviceWorker" in navigator && import.meta.env.PROD)
  navigator.serviceWorker.register("/sw.js");
