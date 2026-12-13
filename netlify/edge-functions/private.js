import { authorized, token } from "../lib/access.mjs";
export default async function gate(req, context) {
  const secret = Netlify.env.get("WAI_ACCESS");
  const url = new URL(req.url);
  const headers = {
    "Cache-Control": "private, no-store",
    "Content-Type": "text/html; charset=utf-8",
    "Content-Security-Policy":
      "default-src 'none'; form-action 'self'; frame-ancestors 'none'",
  };
  if (!secret || secret.length < 32) {
    const reason = !secret
      ? "WAI_ACCESS est absent ou vide pour ce déploiement. Ajoutez la variable dans Netlify avec le contexte Production et la portée Functions ou All scopes."
      : "La valeur de WAI_ACCESS est trop courte. Enregistrez un secret aléatoire d’au moins 32 caractères dans Netlify.";
    return new Response(
      `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Accès privé à configurer</title><h1>Accès privé à configurer</h1><p>${reason}</p><p>Lancez ensuite un nouveau déploiement de production et attendez sa publication.</p></html>`,
      { status: 503, headers },
    );
  }
  if (await authorized(req, secret)) return context.next();
  if (url.pathname !== "/")
    return new Response("Accès privé", { status: 401, headers });
  if (
    req.method === "POST" &&
    req.headers.get("origin") === url.origin &&
    Number(req.headers.get("content-length")) < 2048
  ) {
    const value = (await req.formData()).get("access");
    if (value === secret) {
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
    }
  }
  return new Response(
    '<!doctype html><html lang="fr"><meta name="viewport" content="width=device-width, initial-scale=1"><title>WAi RUN</title><h1>WAi RUN</h1><form method="post"><label>Accès privé Netlify <input type="password" required name="access"></label><button>Entrer</button></form></html>',
    { headers },
  );
}
