# WAi RUN

Application personnelle de course en français. Cinq onglets, coffre chiffré sur l’appareil, séances guidées, imports et calendrier. La synchronisation Garmin se lance depuis **Profil → Garmin Connect**. Ne pas saisir de données privées dans un environnement de test partagé.

**Commencer** · [Installer sur iPhone via Netlify](docs/DEPLOYMENT.md) · [Garmin et fichiers](docs/GARMIN_SETUP.md) · [Rappels](docs/NOTIFICATIONS.md) · [Protection et sauvegarde](docs/SECURITY.md) · [État des fonctions et limites](docs/ROADMAP.md).

## Première utilisation

1. Depuis l’icône installée, toucher **Mode démo**. Alex et toutes les mesures de ce mode sont fictifs. Créer un coffre avec un mot de passe unique. Après rechargement, toucher le même bouton pour déverrouiller.
2. **Profil** → Modifier le profil. Saisir ses références et son objectif en minutes. Les données personnelles ne sont pas préchargées dans le code. **Entraînement** → Coach et disponibilités. Choisir les jours, le plafond de durée et les références encore valables. Conserver la reprise tant que nécessaire. Les notes ne sont pas interprétées.
3. **Aujourd’hui** → Mes sensations. Signaler toute douleur avec le choix Douleur, même si elle est également décrite dans les notes. Ne pas valider une reprise sans avis adapté. Lire la justification avant la séance. Si proposée, toucher Voir la séance puis Démarrer. Laisser l’écran actif et utiliser la montre pour l’enregistrement.
4. **Entraînement** → Calendrier. Choisir la période et le jour, modifier la réservation et enregistrer. Un nouveau calcul peut suspendre une réservation par prudence. Les jours futurs sont provisoires. Exporter le calendrier pour des alarmes indépendantes du site.
5. **Progression** → Historique → Importer. Sélectionner les fichiers, confirmer puis vérifier le sport et les unités. Dans Comparer, ouvrir Zones, tours et équipement pour ajouter chaussures et effort perçu. Ne pas ressaisir une sortie qui sera importée.
6. **Parcours** → Importer GPX. Enregistrer sous un nom. Le fond de carte et le routage sont facultatifs. Lire [Cartographie](docs/MAPPING.md).
7. **Profil** → Sauvegarde chiffrée. Conserver une copie à part et renouveler après chaque changement important. Vérifier la restauration avant d’effacer un appareil.

## Courir avec le téléphone

Dans **Aujourd’hui → Démarrer un run**, laissez **Utiliser le GPS** coché et autorisez la localisation. Si vous courez sur tapis ou sans autorisation GPS, le chrono reste disponible. Arrêtez puis enregistrez le run pour le retrouver dans **Progression**. Une trace GPS mesurée est consultable dans **Parcours**.

Gardez WAi RUN au premier plan. Si l’écran se verrouille ou si vous changez d’application, le chrono se met en pause au changement de visibilité. Sauvegardez le run avant de fermer ou recharger la page. Pour enregistrer votre fréquence cardiaque ou courir écran verrouillé, utilisez la montre et synchronisez la sortie terminée avec Garmin Connect.

Le bouton **Coaching et exercices** ouvre la bibliothèque de démonstrations animées. Les animations restent consultables en mode reprise. Les séances guidées restent soumises aux règles du plan.

## Développement

Le dépôt initial était vide. Avec Node 24, depuis la racine, exécuter `npm ci`, `npm test`, `npm run build` et `npm start`. Port 4173. Dans Codex, utiliser `npm ci --cache /tmp/npm`. Le serveur local n’applique pas le contrôle Netlify. Ne pas l’exposer à Internet. Pour modifier le frontend, `npm run dev` sans service worker. [Tests](docs/TESTING.md) · [Architecture](docs/ARCHITECTURE.md) · [Coûts](docs/COSTS.md).
