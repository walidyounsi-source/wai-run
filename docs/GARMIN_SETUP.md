# Garmin Connect et Forerunner

## Clé API personnelle

1. Dans Garmin Connect Web, ouvrir **Paramètres → Clé API personnelle**, puis **En savoir plus sur les clés API personnelles**. Cette option est disponible sur les comptes où Garmin affiche cette rubrique. Consulter la [documentation Garmin de l’API personnelle](https://developer.garmin.com/gc-developer-program/personal/personal-api).
2. Si une clé a été partagée, la supprimer dans cette rubrique et en créer une nouvelle. Dans Netlify, ouvrir **Project configuration → Environment variables** et créer `GARMIN_API_KEY` avec la nouvelle valeur. Choisir **Functions** pour la portée et **Production** pour le contexte. Éviter les captures qui affichent la clé ou des données personnelles.
3. Redéployer la production, puis ouvrir et déverrouiller WAi RUN. Dans **Profil → Garmin Connect → Vérifier la clé Garmin**, lancer le test. Le serveur appelle l’opération Garmin **Obtain Token** et renvoie seulement le résultat de la vérification à l’application. La clé et le jeton restent côté serveur.
4. La récupération des activités reste à brancher selon le [Swagger Garmin](https://developer.garmin.com/gc-developer-program/personal/swagger-docs/). En attendant, importer les fichiers d’activité depuis Garmin Connect Web.

## Fichiers utilisables aujourd’hui

1. Dans Garmin Connect Web, ouvrir une activité. Chercher dans le menu des actions « Exporter l’original », GPX ou TCX selon disponibilité. Décompresser les archives ZIP dans Fichiers. Préférer FIT pour conserver les mesures.
2. Dans WAi RUN, ouvrir Progression puis Importer. Choisir un ou plusieurs fichiers et confirmer l’aperçu. Vérifier les totaux. Conserver les originaux séparément. Pas de prise en charge des archives globales ni des FIT multisessions.
3. Pour une séance de course proposée, ouvrir Voir la séance, choisir Séance, puis Exporter FIT. Le fichier contient des étapes chronométrées à cible ouverte. La lecture par le SDK a été testée, pas la compatibilité effective de la montre.
4. Si le manuel du modèle autorise le chargement USB de séances FIT et que la montre apparaît en transfert de fichiers, copier le fichier dans GARMIN/NewFiles sans modifier les autres fichiers. Éjecter, puis vérifier les étapes dans les entraînements de course avant de partir. Si le Mac ne monte pas la montre ou si l’import échoue, recréer les étapes dans Garmin Connect → Entraînement et planification → Entraînements → Créer → Course, puis Envoyer vers l’appareil et synchroniser. L’import d’une activité terminée ne remplace pas un entraînement structuré.
