import { distance, type Point } from "./sport.ts";

type Fix = { point: Point; timestamp: number; accuracy: number };
export type RunTrace = { km: number; segments: Point[][]; last?: Fix };

export function recordPosition(trace: RunTrace, position: GeolocationPosition) {
  const { latitude, longitude, accuracy } = position.coords;
  const timestamp = position.timestamp;
  if (
    !Number.isFinite(timestamp) ||
    !(Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180) ||
    !(accuracy > 0 && accuracy <= 50)
  )
    return false;

  const point: Point = [latitude, longitude];
  if (trace.last && timestamp <= trace.last.timestamp) return false;
  const gap = trace.last ? (timestamp - trace.last.timestamp) / 1000 : Infinity;
  if (!trace.last || gap > 30) {
    trace.segments.push([point]);
  } else {
    const km = distance([trace.last.point, point]);
    const meters = km * 1000;
    if (meters < Math.max(4, (accuracy + trace.last.accuracy) / 2)) return true;
    if (meters / gap > 15) return false;
    trace.km += km;
    trace.segments.at(-1)!.push(point);
  }
  trace.last = { point, accuracy, timestamp };
  return true;
}

export function elapsedLabel(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  const pad = (value: number) => String(value).padStart(2, "0");
  return hours
    ? `${hours}:${pad(minutes)}:${pad(seconds % 60)}`
    : `${pad(minutes)}:${pad(seconds % 60)}`;
}
