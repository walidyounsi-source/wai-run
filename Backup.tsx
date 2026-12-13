import { get, set } from "idb-keyval";
import { download } from "./sport";
import { derive, open } from "./vault";
export async function backup() {
  const r = await get("user");
  const encode = (x: ArrayBuffer) => Array.from(new Uint8Array(x));
  download(
    "wai-backup.json",
    JSON.stringify({
      version: 1,
      salt: encode(r.salt),
      iv: encode(r.iv),
      body: encode(r.body),
    }),
  );
}
export function Restore() {
  return (
    <details>
      <summary>Restaurer un coffre chiffré</summary>
      <p>
        Uniquement depuis votre propre sauvegarde. La restauration remplace les
        données locales.
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            const f = new FormData(e.currentTarget);
            const raw = JSON.parse(await (f.get("backup") as File).text());
            const r = {
              salt: new Uint8Array(raw.salt),
              iv: new Uint8Array(raw.iv),
              body: new Uint8Array(raw.body).buffer,
            };
            const state = await open(
              r,
              await derive(String(f.get("secret")), r.salt),
            );
            if (raw.version !== 1 || !Array.isArray(state.runs) || !state.name)
              throw Error();
            if (confirm("Remplacer le coffre de cet appareil ?")) {
              await set("user", r);
              location.reload();
            }
          } catch {
            alert("Fichier invalide ou mot de passe incorrect.");
          }
        }}
      >
        <input name="backup" type="file" accept=".json" required />
        <label>
          Mot de passe de la sauvegarde
          <input name="secret" type="password" required />
        </label>
        <button>Restaurer</button>
      </form>
    </details>
  );
}
