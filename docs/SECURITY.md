# Protection des données

Deux protections indépendantes sont nécessaires.

- En ligne, une Edge Function exige WAI_ACCESS et délivre un cookie signé HMAC-SHA-256 pour sept jours, Secure, HttpOnly et SameSite Strict. L’API vérifie à nouveau la signature, l’origine, la méthode POST et le format JSON. Les déploiements locaux de Vite ne passent pas par cette protection. Après une fuite, changer WAI_ACCESS, redéployer et recréer le rappel.
- Un code court de six lettres ou chiffres offre moins de possibilités qu’un code long. Dans ce mode, Netlify Blobs conserve une clé de signature aléatoire de 256 bits distincte du code. Un compteur commun à tout le site limite les connexions à six tentatives par fenêtre de cinq minutes. Un dépassement bloque temporairement les nouvelles connexions. Si Blobs devient inaccessible, le mode court garde l’accès fermé. Le mode à 32 caractères ou plus reste disponible.
- Le coffre personnel utilise PBKDF2 SHA-256, 600 000 itérations, sel aléatoire de 16 octets, puis AES-GCM 256 bits avec IV aléatoire de 12 octets par écriture. La clé reste en mémoire. Le profil est stocké dans IndexedDB sur une seule origine. Le thème est en clair. Verrouillage manuel, au rechargement, après cinq minutes en arrière-plan ou environ quinze minutes d’inactivité hors guide actif. Une vérification de version refuse une écriture concurrente obsolète. Utiliser un seul onglet.

## Déplacer son coffre

1. Profil → Sauvegarde chiffrée. Conserver le JSON dans un endroit privé distinct du téléphone. Garder la phrase secrète séparément. Tester sur un autre navigateur avant tout effacement.
2. Sur le nouvel appareil, ouvrir Profil en mode démo → Restaurer un coffre chiffré. Choisir le JSON, saisir son mot de passe et confirmer. La restauration remplace les données locales. Déverrouiller, contrôler les sorties.
3. Désactiver le rappel avant Profil → Supprimer mon profil. Les fichiers exportés, copies sur d’autres appareils et données déjà envoyées à des prestataires ne sont pas supprimés. Les exports GPS, journal, activités et calendrier sont en clair.
4. Si le mot de passe est perdu, aucune récupération. Le coffre n’est pas synchronisé automatiquement. Effacer les données du site sans sauvegarde peut entraîner une perte définitive.

Les fichiers statiques peuvent rester disponibles hors connexion après expiration du cookie. L’accès hors ligne repose sur le chiffrement et la sécurité de l’appareil. Aucun logiciel ne protège une session ouverte sur un téléphone compromis. Le rappel, si activé, conserve un abonnement chiffré dans Netlify Blobs. Les prestataires cartographiques reçoivent les informations nécessaires seulement après activation. Aucun appel à une IA externe. Contrôle du code et tests locaux réalisés, audit indépendant et contrôle des accès hébergés encore nécessaires.
