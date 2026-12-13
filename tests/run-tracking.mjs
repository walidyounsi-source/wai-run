import test from "node:test";
import assert from "node:assert/strict";
import { elapsedLabel, recordPosition } from "../run-tracking.ts";
import { lastRecordedHeartRate, mergeGarminActivities } from "../sport.ts";

test("Le GPS ignore les points imprécis et sépare les traces aux interruptions", () => {
  const trace = { km: 0, segments: [] };
  const position = (longitude, seconds, accuracy = 4) => ({
    coords: { latitude: 0, longitude, accuracy },
    timestamp: seconds * 1000,
  });
  assert.equal(recordPosition(trace, position(0, 0)), true);
  assert.equal(recordPosition(trace, position(0.0001, 2, 51)), false);
  assert.equal(recordPosition(trace, position(0.001, 2)), false);
  assert.equal(recordPosition(trace, position(0.00001, 2)), true);
  assert.equal(trace.km, 0);
  assert.equal(recordPosition(trace, position(0.0001, 4)), true);
  assert.ok(Math.abs(trace.km - 0.01112) < 0.00001);
  assert.equal(recordPosition(trace, position(0.01, 35)), true);
  assert.equal(trace.segments.length, 2);
  assert.ok(Math.abs(trace.km - 0.01112) < 0.00001);
  assert.equal(elapsedLabel(3661), "1:01:01");
});

test("Une activité Garmin enrichit le même run sans doubler les kilomètres", () => {
  const phone = {
    day: "2025-01-02",
    start: 1735812000000,
    min: 30,
    km: 4.9,
    sport: "Course",
    source: "GPS WAi RUN",
    trackSegments: [
      [
        [0, 0],
        [0, 0.01],
      ],
    ],
  };
  const garmin = {
    day: phone.day,
    start: phone.start + 2000,
    min: 30.5,
    km: 5,
    garminId: "123456",
    sport: "running",
    source: "Garmin Connect",
    hr: 144,
  };
  const synced = mergeGarminActivities([phone], [garmin, garmin]);
  assert.equal(synced.added, 0);
  assert.equal(synced.updated, 1);
  assert.equal(synced.runs.length, 1);
  assert.deepEqual(synced.runs[0].trackSegments, phone.trackSegments);
  assert.equal(lastRecordedHeartRate([phone]), undefined);
  assert.equal(lastRecordedHeartRate(synced.runs).bpm, 144);
});
