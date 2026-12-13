import { useState } from "react";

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
};

export function GarminAccess({
  locked,
  offline,
}: {
  locked: boolean;
  offline: boolean;
}) {
  const [message, setMessage] = useState("");
  const [checking, setChecking] = useState(false);

  async function checkAccess() {
    setChecking(true);
    setMessage("");
    try {
      const response = await fetch("/api/garmin-status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      if (response.status === 401 || response.status === 403) {
        setMessage("Rouvrez WAi RUN et saisissez votre code d’accès Netlify.");
        return;
      }
      const { result, garminStatus } = await response.json();
      const text = accessMessages[result] ?? "La vérification Garmin a échoué.";
      setMessage(
        Number.isInteger(garminStatus)
          ? `${text} (HTTP ${garminStatus})`
          : text,
      );
    } catch {
      setMessage("La vérification Garmin est indisponible sur ce déploiement.");
    } finally {
      setChecking(false);
    }
  }

  return (
    <>
      <p>
        Vérifiez votre clé Garmin Connect. La synchronisation des activités est
        en préparation.
      </p>
      {locked && <p>Déverrouillez votre profil pour lancer la vérification.</p>}
      {offline && <p>Connectez-vous à Internet pour vérifier la clé.</p>}
      <button
        className="secondary"
        disabled={locked || offline || checking}
        onClick={checkAccess}
      >
        {checking ? "Vérification en cours…" : "Vérifier la clé Garmin"}
      </button>
      {message && <p role="status">{message}</p>}
    </>
  );
}
