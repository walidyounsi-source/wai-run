const tokenUrl =
  "https://personal.connectapi.garmin.com/personalapitoken-service/personal-api/personal-api-key/token";
const activityUrl =
  "https://personal.connectapi.garmin.com/activitylist-service/activities/search/activities";
const activityLimit = 30;

function statusResponse(status, result, garminStatus, data) {
  return Response.json(
    { result, garminStatus, ...data },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

function requestFailure(garminStatus) {
  if ([400, 401].includes(garminStatus))
    return statusResponse(422, "rejected", garminStatus);
  if (garminStatus === 403)
    return statusResponse(422, "access_denied", garminStatus);
  if (garminStatus === 429)
    return statusResponse(429, "rate_limited", garminStatus);
  return statusResponse(502, "upstream_error", garminStatus);
}

async function withGarminTokenResponse(key, handle) {
  const value = key?.trim();
  if (!value) return statusResponse(503, "not_configured");
  if (!/^[!-~]+$/.test(value)) return statusResponse(422, "invalid_format");

  const signal = AbortSignal.timeout(10_000);
  try {
    const response = await fetch(tokenUrl, {
      method: "POST",
      headers: { Authorization: `ApiKey ${value}` },
      redirect: "manual",
      signal,
    });
    const status = response.status;
    if (status === 200 || status === 201) return await handle(response, signal);
    await response.body?.cancel().catch(() => {});
    return requestFailure(status);
  } catch {
    if (signal.aborted) return statusResponse(504, "timeout");
    return statusResponse(502, "network_error");
  }
}

export async function checkGarminAccess(key) {
  return withGarminTokenResponse(key, async (response) => {
    // The response can contain a token. Return only the result of the check.
    await response.body?.cancel().catch(() => {});
    return statusResponse(200, "accepted");
  });
}

function measured(value, max = Infinity) {
  return Number.isFinite(value) && value > 0 && value <= max
    ? value
    : undefined;
}

function activitySummary(item) {
  if (!item || !Number.isSafeInteger(item.activityId) || item.activityId <= 0)
    return null;
  const dateGMT = item.startTimeGMT?.match?.(
    /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}/,
  )?.[0];
  const start =
    measured(item.beginTimestamp) ??
    Date.parse(dateGMT?.replace(" ", "T") + "Z");
  const seconds = measured(item.duration, 7 * 86400);
  if (!Number.isFinite(start) || start < 0 || start > Date.now() || !seconds)
    return null;
  const localDay = item.startTimeLocal?.match?.(/^\d{4}-\d{2}-\d{2}/)?.[0];
  const day =
    localDay && Number.isFinite(Date.parse(localDay))
      ? localDay
      : new Date(start).toISOString().slice(0, 10);
  const kind = item.activityType?.typeKey;
  return {
    garminId: String(item.activityId),
    day,
    start,
    sport:
      typeof kind === "string" && /^[a-z0-9_]{1,60}$/i.test(kind)
        ? kind
        : "Inconnu",
    km: (measured(item.distance) ?? 0) / 1000,
    min: seconds / 60,
    hr: measured(item.averageHR, 255),
    maxHr: measured(item.maxHR, 255),
    power: measured(item.avgPower),
    cadence:
      measured(item.averageRunningCadenceInStepsPerMinute) ??
      measured(item.averageBikingCadenceInRevPerMinute) ??
      measured(item.averageSwimCadenceInStrokesPerMinute),
    ascent: measured(item.elevationGain),
    source: "Garmin Connect",
  };
}

export async function listGarminActivities(key) {
  return withGarminTokenResponse(key, async (response, signal) => {
    const body = await response.text();
    let payload;
    try {
      payload = JSON.parse(body);
    } catch {
      payload = body.trim();
    }
    const token =
      typeof payload === "string"
        ? payload
        : (payload?.access_token ?? payload?.accessToken ?? payload?.token);
    const tokenType = payload?.token_type ?? payload?.tokenType ?? "Bearer";
    if (
      typeof token !== "string" ||
      !/^[A-Za-z0-9._~+/-]+=*$/.test(token) ||
      typeof tokenType !== "string" ||
      tokenType.toLowerCase() !== "bearer"
    ) {
      return statusResponse(502, "token_format");
    }

    const url = new URL(activityUrl);
    url.search = new URLSearchParams({
      start: "0",
      limit: String(activityLimit),
    }).toString();
    const result = await fetch(url, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      redirect: "manual",
      signal,
    });
    if (result.status !== 200) {
      await result.body?.cancel().catch(() => {});
      if ([401, 403].includes(result.status)) {
        return statusResponse(422, "activities_denied", result.status);
      }
      return requestFailure(result.status);
    }
    const rows = await result.json().catch(() => null);
    if (!Array.isArray(rows)) return statusResponse(502, "activities_format");
    const activities = rows
      .slice(0, activityLimit)
      .map(activitySummary)
      .filter(Boolean);
    if (rows.length && !activities.length)
      return statusResponse(502, "activities_format");
    return statusResponse(200, "activities", undefined, {
      activities,
      ignored: Math.min(rows.length, activityLimit) - activities.length,
    });
  });
}
