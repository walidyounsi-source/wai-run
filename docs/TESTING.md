# Vérification
1. Lancer npm test sous Node 24 pour tester allure, déchiffrement, mauvais mot de passe et altération.
2. Compiler avec npm run build et garder npm start actif sur le port 4173.
3. Avec Playwright Python et Chromium dans /usr/bin/chromium, lancer python3 tests/check.py. Un navigateur isolé crée un profil fictif, ajoute une sortie, verrouille, coupe le réseau, recharge et retrouve la sortie. Les cinq onglets sont vérifiés à 320, 393, 768 et 1280 px.
4. Sur iPhone, vérifier aussi clavier, mode clair, VoiceOver, fermeture complète et démarrage en mode avion. Ces contrôles physiques restent à faire.

5. Exécuter python3 tests/mobile.py sur la même compilation. Ce scénario vérifie bilan, disponibilité, animation SVG et pause, calendrier ICS, séance FIT, démarrage et pause du guide, GPX et TCX synthétiques avec doublon, export de trace et restauration du coffre après suppression.
6. npm test couvre aussi la lecture FIT avec contrôle CRC, les intervalles, l’effort interpolé, les règles de prudence, le contrôle d’accès et le routage avec réponse réseau simulée. npm audit examine les avis connus, sans constituer un audit de sécurité complet.
7. Aucun de ces tests ne démontre la réception sur une montre, la livraison push, la connexion Garmin, le service de carte réel ou le déploiement Netlify.
