const tokenUrl =
  "https://personal.connectapi.garmin.com/personalapitoken-service/personal-api/personal-api-key/token";

function statusResponse(status, result, garminStatus) {
  return Response.json(
    { result, garminStatus },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

export async function checkGarminAccess(key) {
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
    // The response can contain a token. Discard its body and report only the HTTP status.
    await response.body?.cancel().catch(() => {});
    const status = response.status;
    if (status === 200 || status === 201)
      return statusResponse(200, "accepted");
    if (status === 400 || status === 401) {
      return statusResponse(422, "rejected", status);
    }
    if (status === 403) return statusResponse(422, "access_denied", status);
    if (status === 429) return statusResponse(429, "rate_limited", status);
    return statusResponse(502, "upstream_error", status);
  } catch {
    if (signal.aborted) return statusResponse(504, "timeout");
    return statusResponse(502, "network_error");
  }
}
