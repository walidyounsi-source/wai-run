import { useState } from "react";
async function send(data: unknown) {
  const r = await fetch("/api/push", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!r.ok) throw Error();
  return r.json();
}
export function Reminder() {
  const [msg, status] = useState("");
  return (
    <details>
      <summary>Rappel iPhone</summary>
      <p>
        Un rappel discret sur l’écran d’accueil, après configuration serveur.
        Horaires UTC, sans ajustement saisonnier.
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget),
            days = f.getAll("days").map(Number);
          if (!days.length) return status("Sélectionnez un jour.");
          try {
            if (
              !("PushManager" in window) ||
              !("Notification" in window) ||
              (await Notification.requestPermission()) !== "granted"
            )
              return status("Installez la PWA et autorisez les notifications.");
            const { key } = await send({});
            if (!key) throw Error();
            const manager = (await navigator.serviceWorker.ready).pushManager;
            const subscription =
              (await manager.getSubscription()) ||
              (await manager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: key,
              }));
            if (
              !(await send({ subscription, days, hour: Number(f.get("hour")) }))
                .ok
            )
              throw Error();
            status("Rappel enregistré.");
          } catch {
            status(
              "Accès privé, serveur Web Push ou abonnement Apple indisponible.",
            );
          }
        }}
      >
        <label>
          Heure UTC
          <input
            name="hour"
            type="number"
            defaultValue="7"
            min="0"
            max="23"
            required
          />
        </label>
        <div className="week">
          {["D", "L", "M", "M", "J", "V", "S"].map((l, i) => (
            <label key={i}>
              {l}
              <input name="days" type="checkbox" value={i} defaultChecked />
            </label>
          ))}
        </div>
        <button>Activer ou modifier</button>
      </form>
      <button
        onClick={async () => {
          try {
            if (!(await send({ remove: true })).ok) throw Error();
            await (
              await (
                await navigator.serviceWorker.ready
              ).pushManager.getSubscription()
            )?.unsubscribe();
            status("Rappel supprimé.");
          } catch {
            status("Suppression non confirmée.");
          }
        }}
      >
        Désactiver
      </button>
      <p role="status">{msg}</p>
    </details>
  );
}
