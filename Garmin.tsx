import { useEffect, useRef, useState } from "react";
import type { Run } from "./sport";

const accessMessages: Record<string, string> = {
  accepted: "Garmin a accepté la clé.",
  not_configured:
    "Enregistrez GARMIN_API_KEY dans les variables du projet Netlify, puis redéployez.",
  invalid_format:
    "La valeur de GARMIN_API_KEY contient un caractère invalide. Recopiez la clé depuis votre gestionnaire de mots de passe, sur une seule ligne.",
  rejected:
    "Garmin a rejeté la demande de jeton. Vérifiez que la clé a été copiée en entier et qu’elle est active dans Garmin Connect.",
  access_denied: "Garmin a refusé l’accès à son API.",
  rate_limited: "Garmin limite les requêtes. Réessayez dans quelques minutes.",
  upstream_error: "L’API Garmin a répondu avec un statut inattendu.",
  timeout: "Garmin n’a pas répondu dans les 10 secondes.",
  network_error: "Le serveur WAi RUN n’a pas pu joindre l’API Garmin.",
  token_format:
    "Garmin a accepté la clé, mais le format du jeton reçu est inconnu.",
  activities_denied:
    "Garmin a refusé la lecture des activités avec le jeton reçu.",
  activities_format:
    "Garmin a répondu dans un format d’activités que WAi RUN ne reconnaît pas.",
};

export function GarminAccess({
  locked,
  offline,
  lastSync,
  importActivities,
}: {
  locked: boolean;
  offline: boolean;
  lastSync: string;
  importActivities: (activities: Run[]) => Promise<string>;
}) {
  const [message, setMessage] = useState("");
  const [job, setJob] = useState<"status" | "activities">();
  const pending = useRef<AbortController | null>(null);

  useEffect(() => () => pending.current?.abort(), []);

  async function request(action: "status" | "activities") {
    if (pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    setJob(action);
    setMessage("");
    try {
      const response = await fetch("/api/garmin-" + action, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
        signal: controller.signal,
      });
      if (response.status === 401 || response.status === 403) {
        setMessage("Rouvrez WAi RUN et saisissez votre code d’accès Netlify.");
        return;
      }
      const { result, garminStatus, activities, ignored } =
        await response.json();
      if (controller.signal.aborted) return;
      if (result === "activities" && Array.isArray(activities)) {
        const summary = await importActivities(activities);
        if (!controller.signal.aborted) {
          setMessage(
            summary +
              (ignored ? ` ${ignored} résumé(s) Garmin ignoré(s).` : ""),
          );
        }
        return;
      }
      const text = accessMessages[result] ?? "La vérification Garmin a échoué.";
      setMessage(
        Number.isInteger(garminStatus)
          ? `${text} (HTTP ${garminStatus})`
          : text,
      );
    } catch {
      if (!controller.signal.aborted)
        setMessage("La connexion Garmin est indisponible sur ce déploiement.");
    } finally {
      pending.current = null;
      if (!controller.signal.aborted) setJob(undefined);
    }
  }

  return (
    <>
      <p>
        Récupérez jusqu’à 30 activités récentes de votre compte Garmin Connect.
      </p>
      {lastSync && (
        <p>
          Dernière synchronisation ·{" "}
          {new Date(lastSync).toLocaleString("fr-FR")}
        </p>
      )}
      {locked && <p>Déverrouillez votre profil pour lancer la vérification.</p>}
      {offline && <p>Connectez-vous à Internet pour vérifier la clé.</p>}
      <button
        className="primary"
        disabled={locked || offline || !!job}
        onClick={() => request("activities")}
      >
        {job === "activities"
          ? "Synchronisation…"
          : "Synchroniser les activités"}
      </button>
      <button
        className="secondary"
        disabled={locked || offline || !!job}
        onClick={() => request("status")}
      >
        {job === "status" ? "Vérification en cours…" : "Vérifier la clé Garmin"}
      </button>
      {message && <p role="status">{message}</p>}
    </>
  );
}
