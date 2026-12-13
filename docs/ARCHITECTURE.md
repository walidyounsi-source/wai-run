# Architecture
Vite et React en TypeScript strict produisent un site statique. Le rendu serveur de Next.js serait inutile pour un coffre mono-appareil hors connexion. Tailwind et les variables CSS centralisent les couleurs et les espacements. Inter est embarquée localement.

- main.tsx gère les cinq vues, les formulaires et la session en mémoire.
- vault.ts sépare cryptographie Web Crypto et calcul d’allure. IndexedDB conserve un enregistrement chiffré contenant profil, objectif, ressentis par date, prochaine séance et sorties.
- cache.mjs génère après compilation la liste fermée des ressources publiques mises en cache. Fermer les anciennes fenêtres pour activer une nouvelle version.
- Avant les imports volumineux, migrer vers des enregistrements versionnés, séparer activités, sources et échantillons. Isoler les adaptateurs réseau derrière une API authentifiée. Si Supabase est retenu, imposer RLS par propriétaire et tester le refus entre comptes avant toute migration.
