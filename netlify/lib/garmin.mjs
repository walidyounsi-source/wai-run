const tokenUrl =
  "https://personal.connectapi.garmin.com/personalapitoken-service/personal-api/personal-api-key/token";

function statusResponse(status, result) {
  return Response.json(
    { result },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

export async function checkGarminAccess(key) {
  if (!key?.trim()) return statusResponse(503, "not_configured");
  try {
    const response = await fetch(tokenUrl, {
      method: "POST",
      headers: {
        Authorization: `ApiKey ${key.trim()}`,
        Accept: "application/json",
      },
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    });
    await response.body?.cancel();
    if (response.status === 200) return statusResponse(200, "accepted");
    if ([400, 401, 403].includes(response.status)) {
      return statusResponse(422, "rejected");
    }
    if (response.status === 429) return statusResponse(429, "rate_limited");
    return statusResponse(502, "unavailable");
  } catch {
    return statusResponse(502, "unavailable");
  }
}
