# Rappels

**Sans serveur push** · Dans Entraînement, sélectionner la période, ouvrir Rappels calendrier, choisir l’heure locale et exporter ICS. Ouvrir le fichier dans un calendrier compatible, importer et vérifier l’alarme 15 minutes avant. Si nécessaire passer par Calendrier sur Mac synchronisé avec iCloud. Il s’agit d’une copie fixe. Après modification, remplacer les événements précédents. Éviter les calendriers partagés.

**Web Push expérimental** · Une seule installation Apple à la fois, rappel générique hebdomadaire aux jours choisis. Le message n’indique aucune donnée de santé.

1. Vérifier les quotas de fonctions et de stockage Blobs. Sur une machine privée avec Node, installer les dépendances du dépôt puis lancer `npx --no-install web-push generate-vapid-keys`. Ne partager aucune sortie. Conserver la paire dans un gestionnaire de secrets.
2. Dans Netlify, ajouter VAPID_PUBLIC, VAPID_PRIVATE et VAPID_CONTACT (adresse de contact précédée de mailto:). Utiliser la portée serveur. Relancer le déploiement. Vérifier la planification horaire de reminder.
3. Sur iOS 16.4 ou ultérieur, ouvrir la PWA installée, déverrouiller le profil, choisir Profil → Rappel iPhone. Choisir les jours et l’heure UTC (Paris à 9 h correspond à 8 h UTC en hiver et 7 h en été), puis Activer et autoriser. Vérifier Réglages → Notifications et les modes de concentration.
4. Tester à la prochaine heure pleine avec l’application fermée. En cas d’échec, vérifier l’abonnement Apple, les variables et les journaux de fonctions sans y inscrire de secrets. La livraison réelle n’est pas validée. Désactiver avant suppression du profil ou rotation du secret WAI_ACCESS. Le dernier appareil enregistré remplace le précédent.

Aucune alerte spécifique à une modification de plan ou à Garmin. L’audio du guide exige l’écran ouvert. Le service worker ne sert pas de minuteur en arrière-plan.
