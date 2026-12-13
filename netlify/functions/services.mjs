import { authorized } from "../lib/access.mjs";
import { checkGarminAccess, listGarminActivities } from "../lib/garmin.mjs";
import { store, validReminder } from "../lib/push.mjs";
export const config = { path: "/api/:action" };
export default async function handle(req, context) {
  const secret = process.env.WAI_ACCESS;
  if (
    !(await authorized(req, secret)) ||
    req.method !== "POST" ||
    req.headers.get("origin") !== new URL(req.url).origin ||
    req.headers.get("content-type") !== "application/json"
  )
    return new Response(null, { status: 403 });
  const action = context.params.action;
  const body = await req.text();
  if (body.length > 8000) return new Response(null, { status: 413 });
  if (action === "garmin-status")
    return checkGarminAccess(process.env.GARMIN_API_KEY);
  if (action === "garmin-activities")
    return listGarminActivities(process.env.GARMIN_API_KEY);
  const input = JSON.parse(body);
  if (action === "push") {
    if (input.remove) {
      await store(null);
      return Response.json({ ok: true });
    }
    if (
      !process.env.VAPID_PUBLIC ||
      !process.env.VAPID_PRIVATE ||
      !process.env.VAPID_CONTACT
    )
      return new Response(null, { status: 503 });
    if (!input.subscription)
      return Response.json({ key: process.env.VAPID_PUBLIC });
    if (!validReminder(input)) return new Response(null, { status: 400 });
    await store(input);
    return Response.json({ ok: true });
  }
  const key = process.env.ORS_KEY;
  if (!key) return new Response(null, { status: 503 });
  const headers = { Authorization: key, "Content-Type": "application/json" };
  const root = "https://api.openrouteservice.org";
  let response;
  if (action === "search")
    response = await fetch(
      root + "/geocode/search?size=1&text=" + encodeURIComponent(input.text),
      { headers },
    );
  else if (
    action === "route" &&
    Array.isArray(input.coordinates) &&
    input.coordinates.length <= 30
  )
    response = await fetch(root + "/v2/directions/foot-walking/geojson", {
      method: "POST",
      headers,
      body: JSON.stringify({
        coordinates: input.coordinates,
        options: input.options,
        elevation: true,
      }),
    });
  else return new Response(null, { status: 400 });
  return new Response(response.ok ? response.body : null, {
    status: response.status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}
