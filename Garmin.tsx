import { useState } from "react";

const accessMessages: Record<string, string> = {
  accepted: "Garmin a accepté la clé.",
  not_configured:
    "Enregistrez GARMIN_API_KEY dans les variables du projet Netlify, puis redéployez.",
  rejected:
    "Garmin a refusé la clé. Vérifiez sa valeur et son état dans Garmin Connect.",
  rate_limited: "Garmin limite les requêtes. Réessayez dans quelques minutes.",
  unavailable: "Le service Garmin est momentanément inaccessible.",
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
      const { result } = await response.json();
      setMessage(accessMessages[result] ?? "La vérification Garmin a échoué.");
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
