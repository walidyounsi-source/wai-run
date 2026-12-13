# Vérification
1. Lancer npm test sous Node 24 pour tester allure, déchiffrement, mauvais mot de passe et altération.
2. Compiler avec npm run build et garder npm start actif sur le port 4173.
3. Avec Playwright Python et Chromium dans /usr/bin/chromium, lancer python3 tests/check.py. Un navigateur isolé crée un profil fictif, ajoute une sortie, verrouille, coupe le réseau, recharge et retrouve la sortie. Les cinq onglets sont vérifiés à 320, 393, 768 et 1280 px.
4. Sur iPhone, vérifier aussi clavier, mode clair, VoiceOver, fermeture complète et démarrage en mode avion. Ces contrôles physiques restent à faire.
