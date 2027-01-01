# BuvetteCampus

Application de la cafétéria du campus : les étudiants rechargent leur carte, puis commandent des plats et des boissons payés avec le solde de la carte.

Ce dépôt contient l'application corrigée, ses tests automatisés et son pipeline d'intégration continue.

| | |
| --- | --- |
| **Étudiant** | Zouari Ahmed Nour |
| **Classe** | 5 GLB SG2 |
| **Matière** | Qualité logicielle et tests automatisés |
| **Enseignante** | Slimen Wejden |
| **Examen** | Principal, semestre 01, 2026/2027 |

## Résultats

Les tests ont révélé **14 défauts** dans la version reçue. Ils sont tous corrigés.

| Niveau | Outil | Tests | Échecs avant correction | Échecs après correction |
| --- | --- | --- | --- | --- |
| Unitaires | Jest | 33 | 10 | 0 |
| Intégration | Jest, Supertest, Testcontainers | 7 | 3 | 0 |
| Bout en bout | Playwright | 4 | 3 | 0 |
| **Total** | | **44** | **16** | **0** |

Deux défauts sont détectés à la fois en unitaire et en intégration, d'où 16 échecs pour 14 défauts.

## Technologies

- **Application :** Node.js, Express, PostgreSQL 16, page web en HTML et JavaScript
- **Tests :** Jest, Supertest, Testcontainers, Playwright
- **Qualité :** ESLint, GitHub Actions

## Prérequis

- Node.js 22, ou 24 et plus
- Docker Desktop, démarré
- Microsoft Edge, pour les tests dans le navigateur
- Ports 3000 et 5432 libres

## Démarrer

```bash
docker compose up -d db     # la base PostgreSQL
npm install
npm start                   # http://localhost:3000
```

À chaque démarrage, l'application recrée la base avec le menu de départ : les données ne sont pas conservées d'un `npm start` à l'autre.

Deux variables d'environnement facultatives permettent de changer la configuration :

| Variable | Rôle | Valeur par défaut |
| --- | --- | --- |
| `DATABASE_URL` | Adresse de la base | `postgres://postgres:postgres@localhost:5432/buvettecampus` |
| `PORT` | Port de l'application | `3000` |

## Commandes

| Commande | Rôle |
| --- | --- |
| `npm start` | Démarre l'application |
| `npm test` | Tests unitaires et d'intégration |
| `npm run test:coverage` | Idem, avec la couverture |
| `npx jest tests/unit` | Tests unitaires seulement, sans Docker |
| `npx jest tests/integration` | Tests d'intégration seulement |
| `npm run e2e` | Tests de bout en bout dans le navigateur |
| `npm run lint` | Analyse statique du code |

Avant `npm run e2e`, démarrer la base avec `docker compose up -d db` et arrêter `npm start` : Playwright lance lui-même l'application sur le port 3000.

## Structure du projet

```text
.github/workflows/ci.yml     pipeline GitHub Actions
public/                      page web
src/
  app.js                     routes de l'API
  server.js                  démarrage de l'application
  cafeteria/                 règles de gestion et accès à la base
  db/init.js                 création des tables et du menu
  domain/                    calcul du total et texte du reçu
tests/
  unit/                      règles de gestion, avec des doubles
  integration/               API avec une vraie base PostgreSQL
  e2e/                       parcours dans le navigateur
SPECIFICATION.md             règles de référence
```

## Stratégie de test

La référence est `SPECIFICATION.md` : chaque résultat attendu vient de la spécification, et non du code.

- **Tests unitaires :** chaque règle est testée seule, avec un faux dépôt de données et un faux envoi d'e-mail. Ils visent surtout les valeurs limites, par exemple 4, 5, 20 et 21 TND pour une recharge.
- **Tests d'intégration :** les requêtes traversent l'API, le service et le SQL. Testcontainers démarre une base PostgreSQL jetable, remise à neuf avant chaque test.
- **Tests de bout en bout :** quatre parcours d'un étudiant, à savoir recharger, commander, utiliser le code promo et commander avec un solde insuffisant.

| Fichier | Règles couvertes |
| --- | --- |
| `tests/unit/topUp.test.js` | RG-02 |
| `tests/unit/pricing.test.js` | RG-05, RG-06 |
| `tests/unit/format.test.js` | RG-08 |
| `tests/unit/order.test.js` | RG-01, RG-03, RG-04, RG-06, RG-07, RG-08 |
| `tests/unit/status.test.js` | RG-09, RG-10 |
| `tests/integration/api.test.js` | RG-01, RG-02, RG-06, RG-07, RG-10, RG-11 |
| `tests/e2e/buvette.spec.js` | RG-02, RG-06, RG-07 et la page web |

## Défauts corrigés

| N° | Règle | Défaut | Fichier |
| --- | --- | --- | --- |
| 1 | RG-01 | Carte inconnue : code 400 au lieu de 404 | `cafeService.js` |
| 2 | RG-02 | Recharge de 5 TND refusée | `cafeService.js` |
| 3 | RG-02 | Solde de 50 TND exactement refusé | `cafeService.js` |
| 4 | RG-03 | Commande de 6 articles acceptée | `cafeService.js` |
| 5 | RG-04 | Quantité égale au stock refusée | `cafeService.js` |
| 6 | RG-05 | Tous les cafés offerts au lieu du premier | `pricing.js` |
| 7 | RG-06 | Réduction calculée avant la formule café | `pricing.js` |
| 8 | RG-08 | Reçu avec le total avant réductions | `cafeService.js` |
| 9 | RG-08 | `emailSent` vrai malgré l'échec de l'envoi | `cafeService.js` |
| 10 | RG-10 | Remboursement annoncé 10 fois trop élevé | `cafeService.js` |
| 11 | RG-11 | Historique dans l'ordre inverse | `pgCafeRepository.js` |
| 12 | RG-06 | Code promo envoyé en minuscules par la page | `cafet.js` |
| 13 | Page web | Message d'erreur de l'API non affiché | `cafet.js` |
| 14 | Page web | Solde non mis à jour après une commande | `cafet.js` |

Le détail (résultat attendu, résultat obtenu, test associé) est dans le rapport Word.

## Pipeline

Le fichier `.github/workflows/ci.yml` s'exécute à chaque envoi sur `main` et à chaque pull request :

1. **lint :** ESLint, sans aucun avertissement toléré.
2. **tests :** seulement si le lint réussit. Tests Jest avec la couverture, puis tests Playwright avec Chromium.

Les rapports de couverture et de Playwright sont téléchargeables depuis la page de chaque exécution, dans l'onglet **Actions**.

## Limite connue

L'application n'envoie pas encore de vrai e-mail : l'envoi par défaut ne fait rien. Un service d'e-mail doit être branché avant la mise en service pour respecter RG-08.

## Problèmes fréquents

| Problème | Solution |
| --- | --- |
| `Cannot find module 'pg'` | Lancer `npm install` |
| Échec d'authentification de l'utilisateur `postgres` | Un autre PostgreSQL occupe le port 5432 : arrêter son service, puis `docker compose restart db` |
| Port 3000 déjà utilisé pendant `npm run e2e` | Arrêter `npm start` avec `Ctrl + C` |
| Tous les tests d'intégration échouent | Vérifier que Docker Desktop est démarré |