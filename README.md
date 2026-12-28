# GMAO

Application de **gestion de maintenance assistée par ordinateur** pour un parc automobile : véhicules, assurances, contrôles techniques, interventions, stock de pièces et documents.

## Sommaire

- [Description](#description)
- [Fonctionnalités](#fonctionnalités)
- [Stack technique](#stack-technique)
- [Architecture](#architecture)
- [Structure du dépôt](#structure-du-dépôt)
- [Installation et lancement](#installation-et-lancement)
  - [Prérequis](#prérequis)
  - [1. Configurer l'environnement](#1-configurer-lenvironnement)
  - [2. Démarrer l'API et la base](#2-démarrer-lapi-et-la-base)
  - [3. Initialiser la base](#3-initialiser-la-base)
  - [4. Lancer le frontend](#4-lancer-le-frontend)
  - [5. Lancer la documentation](#5-lancer-la-documentation)
- [Commandes utiles](#commandes-utiles)
- [Tests et qualité](#tests-et-qualité)
- [Déploiement](#déploiement)
- [Documentation](#documentation)
- [Contribuer](#contribuer)
- [Dépannage](#dépannage)
- [Licence](#licence)

## Description

GMAO centralise le suivi d'un parc automobile au même endroit : état des véhicules, échéances d'assurance et de contrôle technique, historique des interventions, pièces en stock et documents associés (factures, cartes grises, etc.).

L'application distingue deux profils :

- **Utilisateur** : consulte les données et modifie les ressources dont il est propriétaire.
- **Administrateur** : création, archivage/suppression, gestion du stock et de la configuration.

## Fonctionnalités

- Tableau de bord global du parc.
- Véhicules, assurances et contrôles techniques.
- Interventions de maintenance et pièces utilisées.
- Stock de pièces, avec compatibilités véhicules.
- Documents (upload, visionneuse PDF intégrée).
- Rappels et notifications par email.
- Recherche globale, filtres et gestion des utilisateurs et des droits.
- Authentification JWT et réinitialisation de mot de passe.

## Stack technique

| Couche | Technologies |
|---|---|
| API | PHP, Symfony 7.2, API Platform 4, Doctrine, LexikJWTAuthenticationBundle |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, shadcn/ui, TanStack Query, Zustand |
| Base de données | MariaDB |
| Documentation | VitePress |
| Infra | Docker Compose, Apache, Dokploy |
| Qualité / CI | PHPUnit, Vitest, ESLint, GitHub Actions, SonarQube, Commitlint |

## Architecture

```text
Navigateur
  -> frontend React/Vite
  -> API Symfony / API Platform  (préfixe /api)
  -> MariaDB
  -> stockage des documents
```

En local, `make up` lance toute la stack dans Docker : API, base, phpMyAdmin, frontend (port `FRONT_PORT`, 5173 par défaut) et documentation (`DOCS_PORT`, 5174). Le frontend et la documentation peuvent aussi se lancer sur la machine avec `npm run dev`.

## Structure du dépôt

```text
.
├── api/                      # API Symfony (sources, tests, Dockerfiles)
├── frontend/                 # Application React (Vite)
├── docs/                     # Documentation VitePress (utilisateur, admin, technique)
├── testing/                  # Collections d'API Bruno et Postman
├── docker-compose.yml        # Stack de développement
├── docker-compose.preprod.yml # Stack de pré-production (image API avec les fixtures)
├── docker-compose.prod.yml   # Stack de production
├── Makefile                  # Raccourcis Docker / Symfony
├── .env.local.example        # Modèle d'environnement de développement
└── .env.prod.example         # Modèle d'environnement de production
```

## Installation et lancement

### Prérequis

- Docker et Docker Compose
- `make`
- Node.js et npm (frontend et documentation)
- Git

### 1. Configurer l'environnement

```bash
cp .env.local.example .env.local
```

Renseignez ensuite les valeurs de **développement** dans `.env.local` (ports, accès MariaDB, `DATABASE_URL`, secrets, mailer, clés JWT, CORS, URLs). Le fichier n'est pas versionné : ne mettez jamais de valeurs de production dedans.

Le frontend lit son propre fichier :

```bash
cp frontend/.env.example frontend/.env
```

À renseigner : `VITE_API_URL` (URL de l'API) et `VITE_DOCS_URL` (URL de la documentation).

### 2. Démarrer l'API et la base

```bash
make build
make up
```

Services lancés : `database` (MariaDB), `phpmyadmin` et `apache` (API Symfony). Les ports sont ceux définis par `APACHE_PORT` et `PHPMYADMIN_PORT` dans `.env.local`.

### 3. Initialiser la base

```bash
make mep
```

Cette commande réinstalle les dépendances Composer, recrée la base, charge les fixtures et vide le cache. **Elle supprime la base locale** : réservée au développement.

Si les clés JWT n'existent pas dans `api/config/jwt`, générez-les :

```bash
make exec
symfony console lexik:jwt:generate-keypair
```

Pour créer un utilisateur à la main (dans le conteneur) :

```bash
symfony console app:create-user --help
```

### 4. Lancer le frontend

```bash
cd frontend
npm install
npm run dev
```

### 5. Lancer la documentation

```bash
cd docs
npm install
npm run dev
```

## Commandes utiles

| Commande | Effet |
|---|---|
| `make help` | Liste les commandes du Makefile |
| `make build` / `make up` | Construit / démarre les conteneurs |
| `make down` / `make stop` | Arrête (et supprime) / arrête les conteneurs |
| `make restart` | `down` puis `up` |
| `make logs` / `make ps` | Logs / état des conteneurs |
| `make exec` | Shell dans le conteneur `apache` |
| `make mep` | Réinitialise la base + fixtures (dev uniquement) |

Le Makefile cible l'environnement de développement par défaut. `ENV=prod` bascule sur `docker-compose.prod.yml` et `.env.prod` ; `ENV=preprod` sur `docker-compose.preprod.yml` et `.env.preprod`.

## Tests et qualité

**API** (dans le conteneur) :

```bash
docker compose -f docker-compose.yml --env-file .env.local exec apache bin/phpunit
```

Avec couverture :

```bash
docker compose --env-file .env.local exec -T apache vendor/bin/phpunit --coverage-text
```

**Frontend** :

```bash
cd frontend
npm run lint
npm test
npm run build
```

La CI (GitHub Actions, `.github/workflows/build.yml`) construit les images, lance les tests API avec couverture, puis l'analyse SonarQube.

Des collections **Bruno** et **Postman** pour tester l'API sont dans [`testing/`](testing/README.md).

## Déploiement

Le déploiement est géré par Dokploy depuis GitHub Actions :

- merge sur la branche `dev` : pré-production (déploiement automatique une fois la CI verte) ;
- tag `X.Y.Z` : production.

La production utilise `docker-compose.prod.yml` et `.env.prod` (voir `.env.prod.example`). Les volumes de la base, des documents uploadés et des clés JWT doivent être conservés entre les déploiements. Détails dans [docs/guide-technique/deploiement.md](docs/guide-technique/deploiement.md).

## Documentation

La documentation complète est dans [`docs/`](docs/) (site VitePress) :

- [Guide utilisateur](docs/guide-utilisateur/index.md)
- [Guide administrateur](docs/guide-administrateur/index.md)
- [Guide technique](docs/guide-technique/index.md)
- [Références](docs/reference/commandes.md) : commandes, routes API, variables d'environnement, glossaire

## Contribuer

- Branches : `feat/`, `fix/`, `refactor/`, `docs/`, `test/`, `chore/` + un slug (ex. `feat/google-login`), créées depuis `dev`.
- Pas de commit direct sur `main` ni `dev` : passez par une Pull Request vers `dev`.
- Commits au format [Conventional Commits](https://www.conventionalcommits.org/) (vérifié par Commitlint), par exemple `feat(auth): add Google login`.
- Avant de pousser : tests API, `npm run lint`, `npm test` et `npm run build` côté frontend.
- Flux de branches : branche de travail → `dev` (déploie la pré-production) → `main` (puis tag pour la production).

## Dépannage

- **`make` s'arrête avec `.env.local not found`** : créez-le avec `cp .env.local.example .env.local`.
- **Erreur de schéma lors des tests** : dans le conteneur, lancez `php bin/console doctrine:migrations:migrate -n --env=test`.
- **Connexion impossible (JWT)** : vérifiez que les clés existent dans `api/config/jwt`.
- **Port déjà utilisé** : changez `APACHE_PORT` ou `PHPMYADMIN_PORT` dans `.env.local`.

## Licence

Voir [`api/LICENSE`](api/LICENSE) (MIT).
