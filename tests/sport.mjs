import test from "node:test";
import assert from "node:assert/strict";
import { Decoder, Encoder, Profile, Stream } from "@garmin/fitsdk";
import {
  activity,
  workout,
  coach,
  defaults,
  duplicate,
  distance,
  add,
} from "../sport.ts";
import gate from "../netlify/edge-functions/private.js";
import { validReminder } from "../netlify/lib/push.mjs";
import handle from "../netlify/functions/services.mjs";
const day = "2025-02-03";
const state = {
  ...defaults,
  plan: { day: "" },
  runs: [],
  cleared: true,
  feel: { [day]: "En forme" },
};
test("Reprise, douleur persistante, journées de repos et limites", () => {
  const plan = coach(state, day, 7);
  assert.equal(plan[0].title, "Course / marche");
  assert.equal(plan[1].minutes, 0);
  for (const patch of [
    { cleared: false },
    { painNow: true },
    { feel: {} },
    { checks: { [day]: ["4"] } },
    { runs: [{ day }] },
    { runs: [{ day: add(day, -1) }] },
  ])
    assert.equal(coach({ ...state, ...patch }, day, 1)[0].minutes, 0);
  assert.equal(add("2024-02-28", 1), "2024-02-29");
});
test("Distance et doublons entre sources", () => {
  assert.ok(
    Math.abs(
      distance([
        [0, 0],
        [1, 0],
      ]) - 111.195,
    ) < 0.001,
  );
  assert.ok(duplicate({ start: 20000 }, { start: 30000 }));
  assert.ok(!duplicate({ start: 20000 }, { start: 60000 }));
});
test("FIT activité synthétique, conversion, rejet CRC", async () => {
  const e = new Encoder(),
    id = Profile.MesgNum,
    startTime = new Date(day + "T11:00:00Z");
  e.onMesg(id.FILE_ID, {
    type: "activity",
    manufacturer: "development",
    product: 1,
    timeCreated: startTime,
  });
  e.onMesg(id.SESSION, {
    sport: "running",
    startTime,
    totalTimerTime: 1500,
    totalDistance: 5000,
    avgHeartRate: 130,
  });
  const bytes = e.close();
  const run = await activity(new File([bytes], "a.fit"));
  assert.equal(run.min, 25);
  assert.equal(run.km, 5);
  assert.equal(run.hr, 130);
  assert.equal(run.start, +startTime);
  bytes[20] ^= 1;
  await assert.rejects(activity(new File([bytes], "b.fit")));
});
test("Séance FIT décodable avec durées exactes", () => {
  const decoder = new Decoder(
    Stream.fromArrayBuffer(
      workout([
        { label: "Course", seconds: 120 },
        { label: "Marche", seconds: 60 },
      ]).buffer,
    ),
  );
  assert.ok(decoder.checkIntegrity());
  const { messages, errors } = decoder.read();
  assert.equal(errors.length, 0);
  assert.deepEqual(
    messages.workoutStepMesgs.map((s) => s.durationTime),
    [120, 60],
  );
});
test("Accès privé obligatoire, cookie signé, refus des accès API directs", async () => {
  const url = "https://example.org/";
  const req = new Request(url);
  global.Netlify = { env: { get: () => "" } };
  const missing = await gate(req, {});
  assert.equal(missing.status, 503);
  assert.match(await missing.text(), /WAI_ACCESS est absent ou vide/);
  const shortSecret = "synthetic-short-secret";
  global.Netlify.env.get = () => shortSecret;
  const invalid = await gate(req, {});
  assert.equal(invalid.status, 503);
  const invalidPage = await invalid.text();
  assert.match(invalidPage, /un code de 6 lettres ou chiffres/);
  assert.ok(!invalidPage.includes(shortSecret));
  const secret = crypto.randomUUID();
  global.Netlify.env.get = () => secret;
  const response = await gate(
    new Request(url, {
      method: "POST",
      headers: { origin: "https://example.org" },
      body: new URLSearchParams({ access: secret }),
    }),
    {},
  );
  assert.equal(response.status, 303);
  const cookie = response.headers.get("set-cookie").split(";")[0];
  assert.equal(
    await gate(new Request(url, { headers: { cookie } }), { next: () => 42 }),
    42,
  );
  assert.equal(
    (
      await gate(
        new Request(url + "index.html", { headers: { cookie: cookie + "1" } }),
        {},
      )
    ).status,
    401,
  );
  assert.equal((await handle(req, {})).status, 403);
  assert.equal(
    validReminder({ subscription: { endpoint: url }, hour: 1, days: [1] }),
    false,
  );
});
test("Aucune intensité en reprise, même après déplacement manuel", () => {
  const plan = coach(
    { ...state, slots: { [day]: { day, minutes: 40, title: "VMA" } } },
    day,
    1,
  );
  assert.equal(plan[0].minutes, 0);
});
test("Le seuil ou la FC de repos déclenche la prudence", () => {
  const checks = Object.fromEntries(
    Array.from({ length: 8 }, (_, i) => [
      add(day, -i),
      ["", "", "", "", i ? "50" : "62"],
    ]),
  );
  assert.equal(coach({ ...state, checks }, day, 1)[0].minutes, 0);
});
import { bestEffort } from "../sport.ts";
test("Effort interpolé et rupture de signal", () => {
  const pts = [
    [0, 0, 0, 0],
    [10, 0, 0, 50],
    [18, 0, 0, 100],
    [26, 0, 0, 150],
  ];
  assert.equal(bestEffort(pts, 100), 16);
  assert.equal(bestEffort(pts, 75), 12);
  assert.equal(bestEffort([...pts, [90, 0, 0, 220]], 200), null);
});
test("La passerelle refuse les requêtes intersites et limite les destinations de routage", async () => {
  const secret = crypto.randomUUID();
  const { token } = await import("../netlify/lib/access.mjs");
  const cookie = "__Host-wai=" + (await token(secret, Date.now() + 60000));
  const before = global.fetch;
  const old = process.env.WAI_ACCESS,
    prev = process.env.ORS_KEY;
  try {
    process.env.WAI_ACCESS = secret;
    process.env.ORS_KEY = "fixture";
    global.fetch = async (url) => {
      assert.equal(
        url,
        "https://api.openrouteservice.org/v2/directions/foot-walking/geojson",
      );
      return Response.json({ features: [] });
    };
    const request = (origin) =>
      new Request("https://example.org/api/route", {
        method: "POST",
        headers: { cookie, origin, "Content-Type": "application/json" },
        body: JSON.stringify({
          coordinates: [
            [0, 0],
            [0, 1],
          ],
        }),
      });
    const context = { params: { action: "route" } };
    assert.equal(
      (await handle(request("https://other.example"), context)).status,
      403,
    );
    assert.equal(
      (await handle(request("https://example.org"), context)).status,
      200,
    );
  } finally {
    global.fetch = before;
    if (old === undefined) delete process.env.WAI_ACCESS;
    else process.env.WAI_ACCESS = old;
    if (prev === undefined) delete process.env.ORS_KEY;
    else process.env.ORS_KEY = prev;
  }
});
