# Relier GitHub à Netlify

Aucune URL n’est provisionnée par le code. Le compte doit permettre Edge Functions, Functions Node, Blobs et, pour les rappels, les fonctions planifiées. Les intitulés peuvent évoluer. Les pages de documentation Netlify ont répondu HTTP 403 depuis la machine de développement. Vérifier les conditions du compte avant de lancer une compilation.

1. Se connecter à [Netlify](https://app.netlify.com/). Garder une offre gratuite, sans recharge automatique. Si une carte, une option ou des crédits payants sont exigés, arrêter ici.
2. Choisir **Add new project** puis **Import an existing project** et **GitHub**. Autoriser uniquement le dépôt wai-run. Choisir la branche main.
3. Laisser la racine comme dossier de base. Le fichier netlify.toml indique Node 24, la commande `npm run build`, le dossier `dist` et une Edge Function sur toutes les routes. Ne pas téléverser uniquement dist, ce qui supprimerait le verrou serveur.
4. Dans les variables d’environnement du projet, ajouter `WAI_ACCESS`. Choisir un code aléatoire de 6 lettres ou chiffres, ou garder un secret aléatoire d’au moins 32 caractères. Utiliser une valeur différente du mot de passe du coffre. Choisir le contexte **Production** et la portée **Functions** ou **All scopes**. Le mode à six caractères crée sa clé de session automatiquement dans Netlify Blobs. Aucun autre secret n’est à saisir. Désactiver les aperçus des contributions externes. Ne jamais utiliser un préfixe VITE_ pour un secret.
5. Facultativement ajouter [les variables de notification](NOTIFICATIONS.md) et [la clé de routage](MAPPING.md). Enregistrer, puis **Deploy**. Après changement des variables, relancer un déploiement. Sans WAI_ACCESS valide le site doit renvoyer 503.
6. Attendre la réussite. Vérifier dans le panneau que la fonction Edge private et les fonctions services et reminder sont présentes. Copier l’adresse HTTPS donnée par Netlify. Vérifier le certificat et la redirection HTTP vers HTTPS.
7. Avant toute donnée réelle, en navigation privée, vérifier que la racine ne montre que le formulaire d’accès, que /index.html et /manifest.webmanifest refusent l’accès et qu’un mauvais code ne permet pas d’entrer. Si l’application apparaît directement, mettre le site hors ligne et contrôler la configuration Edge. Après le bon code, vérifier les cinq onglets. La session serveur expire après sept jours.

## Si « Accès privé à configurer » reste affiché

- **Absent ou vide**. Dans les variables du projet qui sert l’URL, ouvrir `WAI_ACCESS` et vérifier qu’une valeur est enregistrée pour **Production** et que la portée inclut **Functions**. Une valeur limitée aux builds ou aux aperçus ne suffit pas. Respecter les majuscules et le tiret bas.
- **Format incorrect**. Enregistrer exactement 6 lettres ou chiffres, ou une valeur d’au moins 32 caractères. La page n’affiche jamais sa valeur.
- **Accès temporairement indisponible avec un code court**. Vérifier la disponibilité de Netlify Blobs sur le projet.
- Après la correction, lancer **Deploys → Trigger deploy → Deploy site**. Vérifier que ce déploiement est **Published** pour la production et qu’il est postérieur à l’enregistrement de la variable. Ouvrir ensuite l’URL principale en navigation privée. La page attendue affiche le champ **Accès privé Netlify**.

## Sur l’iPhone

1. Ouvrir cette adresse dans Safari et saisir le code privé. Toucher Partager, puis Sur l’écran d’accueil et Ajouter. Activer « Ouvrir comme app web » si proposé.
2. Depuis l’icône, saisir à nouveau le code si nécessaire. Attendre le premier chargement en ligne. Tester fermeture et réouverture en mode avion puis revenir en ligne. Créer le profil dans l’app installée car son stockage peut être distinct de Safari.
3. Conserver la même URL. Après une mise à jour, fermer toutes les fenêtres puis rouvrir en ligne. Avant tout changement d’appareil ou de domaine, exporter le coffre.
4. Vérifier autorisations, son, géolocalisation et rappels sur place. L’installation physique et le verrou Edge en production restent à valider.
