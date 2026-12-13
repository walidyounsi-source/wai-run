# WAi RUN
Première version locale en français. Aucune inscription externe. Le dépôt était vide à l’audit initial, sans code, CI ou historique à migrer.

1. Dans le terminal Codex, ouvrir le dossier avec `cd /workspace/wai-run`.
2. Avec Node 24, lancer `npm ci --cache /tmp/npm`, puis `npm run build` et `npm start`.
3. Ouvrir l’aperçu du port 4173. « Mode démo » affiche des exemples fictifs. Toucher ce bouton pour créer son profil local avec une phrase secrète unique. Après rechargement, toucher le même bouton pour déverrouiller.
4. Dans Profil, modifier ses références et son objectif. Dans Entraînement, planifier une séance ou ajouter une sortie. Dans Progression, consulter le volume.
5. Pour installer sur iPhone, lire [Installation](docs/DEPLOYMENT.md) avant de saisir des données. Consulter les [limites](docs/SECURITY.md) et la [feuille de route](docs/ROADMAP.md).

Pour développer, utiliser `npm run dev` sans service worker. Tester la version compilée pour le hors connexion.
