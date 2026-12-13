import { Decoder, Encoder, Profile, Stream } from "@garmin/fitsdk";
export type Point = [number, number, number?];
export type Run = {
  day: string;
  km: number;
  min: number;
  start?: number;
  sport?: string;
  track?: Point[];
  trackSegments?: Point[][];
  hr?: number;
  maxHr?: number;
  garminId?: string;
  power?: number;
  cadence?: number;
  ascent?: number;
  shoe?: string;
  rpe?: number;
  source?: string;
  samples?: number[][];
  laps?: number[][];
};
export type Slot = {
  title: string;
  minutes: number;
  day: string;
  why?: string;
};
export const local = (d: Date) => d.toLocaleDateString("sv-SE");
export function add(day: string, n: number) {
  const d = new Date(day + "T12:00");
  d.setDate(d.getDate() + n);
  return local(d);
}
export const running = (r: Run) =>
  !r.sport ||
  /^(running|course|run|(?:trail|treadmill|track|indoor|virtual)[_ ]running|ultra_run)$/i.test(
    r.sport,
  );
export const phoneRecording = (run: Run) =>
  run.source === "GPS WAi RUN" || run.source === "Chrono WAi RUN";
export const duplicate = (a: Run, b: Run) =>
  a.start && b.start
    ? Math.abs(a.start - b.start) < 30000
    : a.day === b.day &&
      Math.abs(a.km - b.km) < 0.1 &&
      Math.abs(a.min - b.min) < 1;
export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

export function combinePhoneImport(recorded: Run, imported: Run): Run | null {
  if (
    !phoneRecording(recorded) ||
    !recorded.start ||
    !imported.start ||
    !duplicate(recorded, imported) ||
    !running(imported) ||
    Math.abs(recorded.min - imported.min) > Math.max(2, recorded.min * 0.2)
  ) {
    return null;
  }
  return {
    ...recorded,
    ...imported,
    // Keep the phone's trace when there is no usable trace in the imported file.
    trackSegments:
      imported.track && imported.track.length >= 2
        ? undefined
        : recorded.trackSegments,
    shoe: recorded.shoe,
    rpe: recorded.rpe,
  };
}

export function mergeGarminActivities(current: Run[], incoming: Run[]) {
  const runs = [...current];
  let added = 0;
  let updated = 0;
  for (const activity of incoming) {
    const sameId = runs.findIndex((run) => run.garminId === activity.garminId);
    const match =
      sameId >= 0
        ? sameId
        : runs.findIndex(
            (run) =>
              !run.garminId &&
              duplicate(run, activity) &&
              (run.sport === activity.sport ||
                (running(run) && running(activity)) ||
                run.sport === "Inconnu"),
          );
    if (match < 0) {
      runs.push(activity);
      added++;
      continue;
    }

    const previous = runs[match];
    const combined = combinePhoneImport(previous, activity) ?? previous;
    const enriched = {
      ...combined,
      garminId: activity.garminId,
      hr: combined.hr ?? activity.hr,
      maxHr: combined.maxHr ?? activity.maxHr,
      cadence: combined.cadence ?? activity.cadence,
      power: combined.power ?? activity.power,
      ascent: combined.ascent ?? activity.ascent,
    };
    if (JSON.stringify(previous) !== JSON.stringify(enriched)) {
      runs[match] = enriched;
      updated++;
    }
  }
  runs.sort(
    (a, b) => b.day.localeCompare(a.day) || (b.start ?? 0) - (a.start ?? 0),
  );
  return { runs, added, updated };
}

function averageHeartRate(samples: number[][]) {
  const measured = samples
    .map((sample) => sample[1])
    .filter((bpm) => bpm > 0 && bpm <= 255);
  return measured.length
    ? Math.round(sum(measured) / measured.length)
    : undefined;
}

export function lastRecordedHeartRate(runs: Run[]) {
  const recent = [...runs].sort(
    (a, b) => b.day.localeCompare(a.day) || (b.start ?? 0) - (a.start ?? 0),
  );
  for (const run of recent) {
    const bpm =
      run.hr && run.hr > 0 && run.hr <= 255
        ? Math.round(run.hr)
        : averageHeartRate(run.samples ?? []);
    if (bpm) return { run, bpm };
  }
}
export function distance(points: Point[]) {
  const rad = Math.PI / 180;
  return sum(
    points.slice(1).map(([a, b], i) => {
      const [x, y] = points[i];
      return (
        12742 *
        Math.asin(
          Math.min(
            1,
            Math.sqrt(
              Math.sin(((x - a) * rad) / 2) ** 2 +
                Math.cos(a * rad) *
                  Math.cos(x * rad) *
                  Math.sin(((y - b) * rad) / 2) ** 2,
            ),
          ),
        )
      );
    }),
  );
}
export function valid(points: Point[]) {
  if (points.some(([a, b]) => !(Math.abs(a) <= 90 && Math.abs(b) <= 180)))
    throw Error("Coordonnées invalides");
  return points;
}
export function parseXML(xml: string) {
  if (/<!DOCTYPE/i.test(xml)) throw Error();
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  const all = (e: Document | Element, n: string) =>
    Array.from(e.getElementsByTagNameNS("*", n));
  const read = (e: Element, n: string) => all(e, n)[0]?.textContent || "";
  if (
    all(doc, "parsererror").length ||
    all(doc, "Activity").length > 1 ||
    all(doc, "trk").length > 1 ||
    all(doc, "trkseg").length > 1
  )
    throw Error();
  const tcx = all(doc, "Activity")[0];
  const pts = all(
    doc,
    tcx ? "Trackpoint" : all(doc, "trkpt").length ? "trkpt" : "rtept",
  );
  const track = valid(
    pts
      .filter((p) => !tcx || read(p, "LatitudeDegrees"))
      .map((p) => [
        Number(
          tcx ? read(p, "LatitudeDegrees") : (p.getAttribute("lat") ?? NaN),
        ),
        Number(
          tcx ? read(p, "LongitudeDegrees") : (p.getAttribute("lon") ?? NaN),
        ),
        Number(read(p, tcx ? "AltitudeMeters" : "ele") || NaN),
      ]),
  );
  const samples = pts
    .map((p) => {
      const heartRate = tcx ? all(p, "HeartRateBpm")[0] : p;
      return [
        Date.parse(read(p, tcx ? "Time" : "time")) / 1000,
        heartRate ? Number(read(heartRate, tcx ? "Value" : "hr")) : 0,
        Number(read(p, tcx ? "Watts" : "power")),
        Number(read(p, "DistanceMeters") || NaN),
      ];
    })
    .filter((p) => Number.isFinite(p[0]));
  const laps = all(doc, "Lap").map((l) => [
    +read(l, "DistanceMeters") / 1000,
    +read(l, "TotalTimeSeconds") / 60,
  ]);
  const start =
    samples[0]?.[0] * 1000 || Date.parse(tcx ? read(tcx, "Id") : "");
  return {
    track,
    hr: averageHeartRate(samples),
    samples,
    start,
    laps,
    sport:
      tcx?.getAttribute("Sport") ||
      read(doc.documentElement, "type") ||
      "Inconnu",
    km: sum(laps.map((l) => l[0])) || distance(track),
    min:
      sum(laps.map((l) => l[1])) ||
      ((samples.at(-1)?.[0] ?? 0) - start / 1000) / 60,
  };
}
export function fit(buffer: ArrayBuffer) {
  const decoder = new Decoder(Stream.fromArrayBuffer(buffer));
  if (!decoder.checkIntegrity()) throw Error();
  const { messages: m, errors } = decoder.read();
  const s = m.sessionMesgs?.[0];
  if (errors.length || !s || m.sessionMesgs?.length !== 1) throw Error();
  const records = m.recordMesgs || [];
  return {
    sport: String(s.sport ?? "Inconnu"),
    start: Number(s.startTime),
    km: Number(s.totalDistance) / 1000,
    min: Number(s.totalTimerTime) / 60,
    hr: s.avgHeartRate,
    maxHr: s.maxHeartRate,
    power: s.avgPower,
    cadence: s.avgCadence,
    ascent: s.totalAscent,
    track: valid(
      records
        .filter((r) => r.positionLat != null && r.positionLong != null)
        .map((r) => [
          (Number(r.positionLat) * 180) / 2 ** 31,
          (Number(r.positionLong) * 180) / 2 ** 31,
          r.enhancedAltitude ?? r.altitude,
        ]),
    ),
    samples: records.map((r) => [
      Number(r.timestamp) / 1000,
      r.heartRate || 0,
      r.power || 0,
      r.distance ?? NaN,
    ]),
    laps: (m.lapMesgs || []).map((l) => [
      Number(l.totalDistance) / 1000,
      Number(l.totalTimerTime) / 60,
    ]),
  };
}
export async function activity(file: File): Promise<Run> {
  if (file.size > 16000000) throw Error();
  const binary = /\.fit$/i.test(file.name);
  const a = binary
    ? fit(await file.arrayBuffer())
    : parseXML(await file.text());
  if (!(
    a.start > 0 &&
    a.start <= Date.now() &&
    a.min > 0 &&
    a.min < 1e5 &&
    a.km >= 0 &&
    a.km < 1e5
  ))
    throw Error();
  return {
    ...a,
    day: local(new Date(a.start)),
    source: binary ? "FIT" : file.name.split(".").pop()?.toUpperCase(),
  };
}
export type Stage = { label: string; seconds: number };
export function workout(steps: Stage[]) {
  const encoder = new Encoder();
  const write = (id: number, msg: Record<string, unknown>) =>
    encoder.onMesg(id, msg as Parameters<Encoder["onMesg"]>[1]);
  write(Profile.MesgNum.FILE_ID, {
    manufacturer: "development",
    product: 1,
    type: "workout",
    timeCreated: new Date(),
  });
  write(Profile.MesgNum.WORKOUT, {
    sport: "running",
    numValidSteps: steps.length,
    wktName: "WAi RUN",
  });
  steps.forEach(({ label, seconds }, messageIndex) =>
    write(Profile.MesgNum.WORKOUT_STEP, {
      messageIndex,
      wktStepName: label.slice(0, 14),
      durationType: "time",
      durationValue: seconds * 1000,
      targetType: "open",
      targetValue: 0,
      intensity: label.includes("Marche") ? "recovery" : "active",
    }),
  );
  return encoder.close();
}
export function download(name: string, data: BlobPart) {
  const el = document.createElement("a");
  el.href = URL.createObjectURL(new Blob([data]));
  el.download = name;
  el.click();
  setTimeout(() => URL.revokeObjectURL(el.href), 30000);
}
export const defaults = {
  cleared: false,
  returning: true,
  days: [1, 3, 6],
  slots: {} as Record<string, Slot>,
  checks: {} as Record<string, string[]>,
  routes: [] as { name: string; points: Point[] }[],
  max: 0,
  threshold: 0,
  ftp: 0,
  baseline: 0,
  vo2: 0,
  limit: 15,
  injury: "",
  painSince: "",
  painNow: false,
  lastGarminSync: "",
};
export type State = typeof defaults & {
  runs: Run[];
  goal: string;
  target: string;
  feel: Record<string, string>;
  plan: Slot;
};
export function coach(d: State, today: string, n: number): Slot[] {
  const last = d.checks[today] || [];
  const recent = d.runs.filter(
    (r) => r.day >= add(today, -6) && r.day <= today,
  );
  const previous = d.runs.filter(
    (r) => running(r) && r.day >= add(today, -28) && r.day < today,
  );
  const longest = Math.max(0, ...previous.map((r) => r.min));
  const tired =
    d.feel[today] === "Fatigue" ||
    (!!last[0] && +last[0] < 6) ||
    (+last[1] > 0 && +last[1] < 0.8 * d.baseline) ||
    +last[2] >= 7 ||
    recent.some((r) => r.day >= add(today, -1) && (r.rpe || 0) >= 8);
  const pain = d.painNow || d.feel[today] === "Douleur";
  const flags = strain(d, today);
  const calendar: Slot[] = [];
  for (let i = 0; i < n; i++) {
    const day = add(today, i),
      week = new Date(day + "T12:00").getDay();
    const left = (Date.parse(d.goal) - Date.parse(day)) / 86400000;
    const manual = d.slots[day] ?? (d.plan.day === day ? d.plan : null);
    const push = (title: string, minutes: number, why: string) =>
      calendar.push({ day, title, minutes, why });
    const rest = (reason: string) => push("Repos", 0, reason);
    const done = d.runs.find((r) => r.day === day);
    if (pain)
      rest(
        "Douleur signalée. Suspendez la course et consultez un professionnel, surtout si la douleur est localisée, persistante, à la marche, au repos ou la nuit.",
      );
    else if (done) rest("Activité enregistrée. Pas de rattrapage.");
    else if (!d.cleared)
      rest(
        "Reprise en attente d’avis professionnel. Renseignez vos restrictions dans Entraînement.",
      );
    else if (!i && !d.feel[today])
      rest("Complétez vos sensations avant la séance.");
    else if (i < 2 && flags.length) rest("Prudence · " + flags.join(", "));
    else if (i < 2 && tired)
      rest(
        "Fatigue, sommeil court, VFC basse ou effort intense récent. Réévaluez demain.",
      );
    else if (
      manual &&
      manual.minutes &&
      d.returning &&
      (manual.title !== "Course / marche" || manual.minutes > d.limit)
    )
      rest(
        "Séance manuelle incompatible avec le mode reprise ou le plafond choisi.",
      );
    else if (
      manual &&
      manual.minutes &&
      (recent.some((r) => r.day === add(day, -1)) || calendar.at(-1)?.minutes)
    )
      rest("Séance manuelle suspendue pour espacer les efforts.");
    else if (manual)
      push(
        manual.title,
        manual.minutes,
        "Choix manuel. Vérifiez la tolérance avant de commencer.",
      );
    else if (!d.days.includes(week) || left < 0)
      rest("Journée libre ou objectif passé.");
    else if (
      recent.some((r) => r.day === add(day, -1)) ||
      calendar.at(-1)?.minutes ||
      d.slots[add(day, 1)]?.minutes
    )
      rest("Espacement des efforts et récupération.");
    else if (left === 0)
      rest("Jour de course. Aucune validation médicale automatique.");
    else if (
      calendar.slice(-6).filter((s) => s.minutes).length +
        recent.filter((r) => r.day >= add(day, -6)).length >=
      3
    )
      rest("Trois activités sur sept jours.");
    else if (d.returning)
      push(
        "Course / marche",
        Math.min(30, d.limit),
        "Reprise sans progression automatique. Alternez à allure conversationnelle uniquement selon le protocole validé.",
      );
    else if (left <= 2) rest("Allègement avant la compétition.");
    else if (
      week === 3 &&
      left > 10 &&
      left < 43 &&
      previous.length >= 8 &&
      d.limit >= 30 &&
      previous.filter((r) => r.rpe && r.rpe <= 4).length >= 4 &&
      d.threshold
    )
      push(
        "Fractionné",
        25,
        "Phase spécifique. Historique régulier et efforts faciles déclarés. Alterner effort contrôlé et marche, sans sprint.",
      );
    else if (week === 3 && left > 10)
      push(
        "Renforcement",
        10,
        "Travail de contrôle et stabilité, sans impact.",
      );
    else
      push(
        week === 6 && longest >= 35 && left > 14
          ? "Sortie longue"
          : "Endurance facile",
        Math.floor(
          Math.min(
            d.limit,
            left <= 7 ? 15 : week === 6 ? 45 : 30,
            longest || 15,
          ),
        ),
        "Effort conversationnel limité par le plafond choisi et les sorties des quatre dernières semaines.",
      );
  }
  return calendar;
}
export function trends(d: State, day: string) {
  return [7, 14, 28, 42].map((days) => {
    const runs = d.runs.filter(
      (r) =>
        r.day <= day && r.day >= add(day, 1 - days) && running(r) && r.km > 0,
    );
    const km = sum(runs.map((r) => r.km));
    return {
      days,
      km,
      count: runs.length,
      min: sum(runs.map((r) => r.min)),
      bpm: runs.filter((r) => r.hr).map((r) => r.hr!),
    };
  });
}
export function strain(d: State, day: string) {
  const [week, , , six] = trends(d, day);
  const flags: string[] = [];
  const last = d.checks[day] || [];
  const reference = Object.entries(d.checks)
    .filter(([date]) => date < day && date >= add(day, -28))
    .map(([, values]) => Number(values[4]))
    .filter(Boolean);
  if (reference.length >= 7 && +last[4] > sum(reference) / reference.length + 8)
    flags.push("FC de repos supérieure à votre moyenne récente");
  if (six.count >= 8 && week.km > (1.3 * (six.km - week.km)) / 5)
    flags.push("volume supérieur aux cinq semaines précédentes");
  if (
    d.runs.some(
      (r) =>
        r.day >= add(day, -1) &&
        r.day <= day &&
        ((d.threshold && r.hr && r.hr >= d.threshold) ||
          (r.samples &&
            d.max &&
            r.samples.filter((s) => s[1] >= 0.9 * d.max).length >
              r.samples.length * 0.2)),
    )
  )
    flags.push("activité soutenue récente");
  return flags;
}
// Minimum elapsed time over a measured distance, with interpolation only
// between adjacent samples. Discontinuities split the effort.
export function bestEffort(samples: number[][], meters: number) {
  let left = 0,
    best = Infinity;
  for (let i = 1; i < samples.length; i++) {
    const [t, , , m] = samples[i],
      prev = samples[i - 1];
    if (
      !Number.isFinite(t) ||
      !Number.isFinite(m) ||
      !Number.isFinite(prev[3]) ||
      !Number.isFinite(prev[0]) ||
      m < prev[3] ||
      t <= prev[0] ||
      t - prev[0] > 30
    ) {
      left = i;
      continue;
    }
    if (m - samples[left][3] < meters) continue;
    while (left + 1 < i && samples[left + 1][3] <= m - meters) left++;
    const [a, , , x] = samples[left],
      [b, , , y] = samples[left + 1];
    if (y > x)
      best = Math.min(best, t - a - ((m - meters - x) * (b - a)) / (y - x));
  }
  return Number.isFinite(best) ? best : null;
}
