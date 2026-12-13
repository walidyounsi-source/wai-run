# Garmin Connect et Forerunner

## Accès officiel

1. Se connecter directement sur [Garmin Developer](https://developer.garmin.com/) puis ouvrir [Garmin Connect Developer Program](https://developer.garmin.com/gc-developer-program/overview/). Le réseau de développement a renvoyé HTTP 403. Aucun droit pour particulier ni offre nommée Personal API n’a pu être confirmé.
2. Vérifier si votre type de compte est éligible. Si une candidature est disponible, décrire l’usage personnel réel et demander les autorisations de lecture des activités, historique et santé, puis celles d’écriture des entraînements si proposées. Ne pas déclarer une entreprise fictive. Si réservé aux partenaires ou payant, rester sur les fichiers.
3. Après acceptation éventuelle, relever dans la documentation authentifiée les produits activés, les règles de consentement, URL de redirection, notifications, formats, limites et délais d’historique. Communiquer uniquement la référence de la documentation et les autorisations obtenues. Ne jamais fournir de mot de passe, clé, code temporaire ou jeton dans le chat.
4. Une nouvelle intégration serveur restera nécessaire avant toute saisie de clés. Aucun endpoint, écran de consentement ou transfert automatique n’est simulé. Profil → Garmin Connect donne le statut. Aucune modification du lien Strava existant.

## Fichiers utilisables aujourd’hui

1. Dans Garmin Connect Web, ouvrir une activité. Chercher dans le menu des actions « Exporter l’original », GPX ou TCX selon disponibilité. Décompresser les archives ZIP dans Fichiers. Préférer FIT pour conserver les mesures.
2. Dans WAi RUN, ouvrir Progression puis Importer. Choisir un ou plusieurs fichiers et confirmer l’aperçu. Vérifier les totaux. Conserver les originaux séparément. Pas de prise en charge des archives globales ni des FIT multisessions.
3. Pour une séance de course proposée, ouvrir Voir la séance, choisir Séance, puis Exporter FIT. Le fichier contient des étapes chronométrées à cible ouverte. La lecture par le SDK a été testée, pas la compatibilité effective de la montre.
4. Si le manuel du modèle autorise le chargement USB de séances FIT et que la montre apparaît en transfert de fichiers, copier le fichier dans GARMIN/NewFiles sans modifier les autres fichiers. Éjecter, puis vérifier les étapes dans les entraînements de course avant de partir. Si le Mac ne monte pas la montre ou si l’import échoue, recréer les étapes dans Garmin Connect → Entraînement et planification → Entraînements → Créer → Course, puis Envoyer vers l’appareil et synchroniser. L’import d’une activité terminée ne remplace pas un entraînement structuré.
