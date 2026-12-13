import { accessMode, authorized, serverSecret, token } from "../lib/access.mjs";
import { reserveAttempt, shortAccessStore } from "../lib/short-access.mjs";

export default async function gate(
  req,
  context,
  getAccessStore = shortAccessStore,
) {
  const access = Netlify.env.get("WAI_ACCESS");
  const mode = accessMode(access);
  const url = new URL(req.url);
  const headers = {
    "Cache-Control": "private, no-store",
    "Content-Type": "text/html; charset=utf-8",
    "Content-Security-Policy":
      "default-src 'none'; form-action 'self'; frame-ancestors 'none'",
  };
  if (!mode) {
    const reason = !access
      ? "WAI_ACCESS est absent ou vide pour ce déploiement. Ajoutez la variable dans Netlify avec le contexte Production et la portée Functions ou All scopes."
      : "Utilisez dans WAI_ACCESS un code de 6 lettres ou chiffres, ou une valeur d’au moins 32 caractères.";
    return new Response(
      `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Accès privé à configurer</title><h1>Accès privé à configurer</h1><p>${reason}</p><p>Lancez ensuite un nouveau déploiement de production et attendez sa publication.</p></html>`,
      { status: 503, headers },
    );
  }
  const unavailable = () =>
    new Response(
      "Accès temporairement indisponible. Réessayez dans quelques minutes.",
      { status: 503, headers },
    );
  let hasSession;
  try {
    const store =
      mode === "short" && req.headers.get("cookie")?.includes("__Host-wai=")
        ? getAccessStore()
        : undefined;
    hasSession = await authorized(req, access, { store });
  } catch {
    return unavailable();
  }
  if (hasSession) return context.next();
  if (url.pathname !== "/")
    return new Response("Accès privé", { status: 401, headers });
  if (
    req.method === "POST" &&
    req.headers.get("origin") === url.origin &&
    Number(req.headers.get("content-length")) < 2048
  ) {
    let value;
    try {
      value = (await req.formData()).get("access");
    } catch {
      return new Response("Formulaire invalide", { status: 400, headers });
    }
    if (typeof value !== "string" || value.length > 1024) {
      return new Response("Formulaire invalide", { status: 400, headers });
    }
    try {
      const store = mode === "short" ? getAccessStore() : undefined;
      if (store) {
        const retryAfter = await reserveAttempt(store);
        if (retryAfter) {
          return new Response(
            "Trop de tentatives. Réessayez dans quelques minutes.",
            {
              status: 429,
              headers: { ...headers, "Retry-After": String(retryAfter) },
            },
          );
        }
      }
      if (value !== access) {
        return new Response(
          "Code incorrect. Revenez en arrière pour réessayer.",
          { status: 401, headers },
        );
      }
      const secret = await serverSecret(access, { store, initialize: true });
      if (!secret) return unavailable();
      const signed = await token(secret, Date.now() + 604800000);
      return new Response(null, {
        status: 303,
        headers: {
          ...headers,
          Location: "/",
          "Set-Cookie":
            "__Host-wai=" +
            signed +
            "; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=604800",
        },
      });
    } catch {
      return unavailable();
    }
  }
  return new Response(
    '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>WAi RUN</title><h1>WAi RUN</h1><form method="post"><label>Accès privé Netlify <input type="password" required name="access" autocomplete="current-password"></label><button>Entrer</button></form></html>',
    { headers },
  );
}
