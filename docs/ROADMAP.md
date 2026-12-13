# État de livraison

| Domaine | Disponible dans le code | Limites et validation restante |
|---|---|---|
| Fondations | Cinq onglets, thèmes, PWA, coffre, sauvegarde et restauration | Hébergement et appareil physique à vérifier. Pas de réplication distante du coffre |
| Activités | Synchronisation Garmin à la demande, imports FIT, GPX et TCX, chrono et GPS au premier plan | Chaîne Garmin réelle à valider sur Netlify. Pas de synchronisation planifiée, de données cardiaques en direct, d’archives ZIP ni de FIT multisession |
| Coach | Programme quotidien déterministe, plafond, repos, questionnaire, jours disponibles, réservations, historique, journal | Pas de validation médicale ou d’analyse sémantique des notes. Pas de plans spécialisés complets par distance, de calibration automatique des allures ni d’adaptation VO₂max |
| Séance | Chronomètre, étapes, alerte sonore, voix si disponible, FIT chronométré à cible ouverte et ICS | Pas de transfert automatique, validation montre, guide arrière-plan ou entraînement FIT à cibles complexes |
| Carte | Traces, bibliothèque locale, GPX, distance, D+, interface de routage optionnelle | Vérifier OpenRouteService et tuiles. Navigation et sélection automatique selon terrain à développer |
| Renforcement | 18 démonstrations SVG schématiques, circuits guidés, pause et reprise, multisport manuel et import | Bibliothèque partielle, pas de suivi de poids, de prescription clinique ou de personnalisation exercice par exercice |
| Performance | Volume, charge session-RPE si renseignée, comparaisons, zones, tours, efforts, chaussures, estimation 10 km | Pas d’équivalence aux analyses propriétaires, de stratégie complète, de laboratoire, de nutrition individualisée ou de bilans physiologiques complets |
| Rappels | ICS et infrastructure Web Push pour un rappel générique | Réception Apple et exécution planifiée à tester, pas de notifications automatiques par événement |
| Qualité | Tests locaux, compilation et vérification des dépendances | Validation Safari, VoiceOver, coûts, déploiement, tests de charge et audit externe à faire |
