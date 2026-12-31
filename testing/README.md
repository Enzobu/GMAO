# Tests d'API (Bruno et Postman) et E2E du front

Deux collections équivalentes qui couvrent **toute l'API** (387 requêtes, 717 assertions
chacune), un environnement chacun (`gmao_local`) :

```text
testing/
├── bruno/      # OpenCollection YAML (Bruno) + fixtures/
└── postman/    # Collection v2.1 + environnement + fixtures/
```

Les deux outils ont **la même matrice de scénarios** : chaque route et chaque méthode,
avec le cas nominal et, selon la route, la validation (400/422), 401 (sans token),
403 (utilisateur non propriétaire ou non admin), 404, 409 et les règles métier.

## Prérequis

1. Lancer l'API en local (`make up`, puis `make mep` pour charger les fixtures :
   réservé au développement).
2. Le dossier de stockage des documents doit exister (`DOCUMENT_DIRECTORY`), sinon les
   scénarios `Documents` et `VehicleHistoryArchive` échouent en 500.
3. Fournir les mots de passe des deux comptes des fixtures (`adminPassword` et
   `userPassword`, jamais commités : l'environnement les contient vides). Le compte
   `user@example.com` sert aux scénarios 403, le compte `admin@example.com` aux
   scénarios nominaux d'administration.

## Variables

| Variable | Rôle |
|---|---|
| `baseUrl` | URL de l'API avec son préfixe (`http://localhost:8000/api`) |
| `adminEmail` / `adminPassword` | compte administrateur des fixtures |
| `userEmail` / `userPassword` | compte utilisateur simple des fixtures |
| `vehicleId` / `maintenanceTypeId` | véhicule et type utilisés par le dossier `MaintenancePlans` (1 par défaut) |
| `adminAccessToken` / `userAccessToken` | remplis par les requêtes de login, jamais écrits dans un fichier |
| `qaRun`, `qaPlate*`, `qaPassword` | générés à chaque exécution par la première requête de `Auth` |
| `qaRefresh*` | refresh tokens des scénarios de session (dossier `Auth`), en mémoire uniquement |
| `qa*Id`, `qa*PublicId` | identifiants des ressources créées par les scénarios |

Les tokens et les identifiants restent **en mémoire** pendant l'exécution (`bru.setVar`
côté Bruno, variables d'environnement Postman non sauvegardées).

## Ordre d'exécution et données de test

Les scénarios s'enchaînent : lancez **toujours la collection entière** (le dossier `Auth`
d'abord : il se connecte et génère les noms de test). Chaque ressource testée est
créée par la collection elle-même, avec un nom unique par exécution (`qaRun`) : pas de
dépendance aux identifiants des fixtures, sauf pour `MaintenancePlans` (`vehicleId`,
`maintenanceTypeId`) et les deux comptes de connexion. Les collections sont rejouables
sans réinitialiser la base.

Le dossier `Cleanup` supprime (suppression logique) ce qui peut l'être. Restent après
une exécution : le type de pièce créé (`409` tant qu'une pièce, même supprimée, l'utilise),
les adresses (aucune route `DELETE`), les documents et les demandes de réinitialisation
de mot de passe. Sur une base de développement, ce n'est pas gênant ; `make mep` remet
tout à zéro.

## Bruno

Ouvrir `testing/bruno` dans Bruno et choisir l'environnement `gmao_local`. En ligne de
commande (Bruno CLI) :

```bash
cd testing/bruno
bru run --env gmao_local \
  --env-var adminPassword="<mot de passe admin>" \
  --env-var userPassword="<mot de passe user>"
```

## Postman

Importer `testing/postman/gmao.postman_collection.json` et
`testing/postman/gmao_local.postman_environment.json`, sélectionner l'environnement
`gmao_local`, puis lancer la collection (Runner). Les scénarios d'envoi de fichier lisent
`fixtures/qa-document.txt` : définir `testing/postman` comme dossier de travail
(Settings → Working directory). Avec Newman :

```bash
cd testing/postman
newman run gmao.postman_collection.json -e gmao_local.postman_environment.json \
  --working-dir . \
  --env-var adminPassword="<mot de passe admin>" \
  --env-var userPassword="<mot de passe user>"
```

## Couverture

| Dossier | Scénarios | Contenu |
|---|---:|---|
| Auth | 17 | login 200/401, `/me` (admin, user, sans token), refresh token (rotation, rejeu 401 qui coupe la session, inconnu 401, corps absent 422), déconnexion 204 puis refresh 401 |
| Users | 19 | CRUD admin, 403/401, doublon, suppression logique |
| Addresses | 12 | CRUD sans suppression, 403/401, validation |
| Vehicles | 25 | CRUD, propriétaire/admin, plaque invalide, doublon, suppression logique |
| MaintenanceTypes / PartTypes | 19 + 19 | CRUD admin, doublon 422, suppression logique |
| Parts | 22 | CRUD, quantité, type obligatoire, doublon de type par véhicule (409) |
| InspectionCenters | 20 | CRUD avec adresse imbriquée, format du téléphone |
| Maintenances | 39 | kilométrage (409, `forceMileage` admin), complétion, pièces (compatibilité, doublon, stock insuffisant 409, consommation et restitution du stock), `nextDue*` en lecture seule |
| MaintenanceParts | 12 | lignes de pièces, 403/401 |
| MaintenancePlans | 17 | voir ci-dessous |
| VehicleInsurances | 20 | CRUD, propriétaire, fréquence invalide |
| VehicleInspections | 20 | CRUD, kilométrage (409/422), résultat invalide |
| Documents | 28 | envoi (multipart), liste, consultation, téléchargement, renommage, suppression, 403/404 |
| VehicleHistoryArchive | 4 | archive ZIP, 404, 401 |
| Profile | 9 | lecture, mise à jour, réinitialisation depuis le profil |
| PasswordReset | 5 | demande (même réponse pour un e-mail inconnu), token invalide |
| Dashboard | 3 | admin, user, 401 |
| Cleanup | 15 | suppression logique des ressources créées |

`MaintenancePlans` (17 scénarios) : création, doublon 409, validation 422, 401, 403
non-propriétaire, lecture, mise à jour, suppression logique.

## Défauts d'API constatés

Les créations invalides ou en doublon (e-mail, immatriculation, nom, champs obligatoires
manquants, adresse du centre, assureur, véhicule d'un entretien) renvoient bien `422`
et sont couvertes par des scénarios `422`. `isExternal` absent à la création d'un
entretien vaut `false`.

Autres comportements à connaître :

- Tout utilisateur authentifié peut **lire** les véhicules, les documents et télécharger
  l'archive d'historique de n'importe quel véhicule (la lecture n'est pas limitée au
  propriétaire). Seules les écritures sont restreintes. Les scénarios le documentent.
- `PATCH /inspection_centers` avec un téléphone non numérique (`abc`) est
  acceptée et le champ est silencieusement vidé ; les scénarios utilisent un format
  invalide qui déclenche le `422` (`02`).

## Résultats

Exécution complète contre l'API locale (serveur PHP + SQLite, sans Docker), base
réinitialisée avant chaque outil, puis rejouée sans réinitialisation :

| Outil | Requêtes | Tests | Échecs |
|---|---:|---:|---:|
| Bruno CLI 4.4.0 | 387 | 717 | 0 |
| Newman 6.2.3 | 387 | 717 | 0 |

Non exécutées : les suites contre l'API **MariaDB** de `make up` (pas de démon Docker dans
l'environnement où ces collections ont été écrites) et en CI.

## Tests E2E du front (Playwright)

Les specs sont dans `frontend/e2e/`. Elles pilotent le vrai front contre la vraie API et
la base avec les fixtures. Parcours couverts :

| Spec | Parcours |
|---|---|
| `login.spec.ts` | redirection d'un visiteur anonyme, identifiants invalides, connexion admin |
| `session.spec.ts` | session qui survit à l'expiration du JWT (refresh), retour à la connexion si le refresh token est révoqué, déconnexion qui révoque le jeton côté serveur |
| `vehicles.spec.ts` | création d'un véhicule, immatriculation en double (l'API doit répondre `422`) |
| `vehicle-detail.spec.ts` | création d'un plan d'entretien, envoi d'un document |
| `orders.spec.ts` | création d'un fournisseur puis d'une commande avec facture, fournisseur en double (`422` affiché) |
| `intervention-actions.spec.ts` | démarrer puis terminer une intervention depuis sa page de détail |
| `pwa.spec.ts` | manifeste valide et icônes accessibles, service worker qui ne met en cache que l'application (jamais l'API) |

Chaque exécution crée ses propres données (immatriculation aléatoire) : les specs sont
rejouables sans réinitialiser la base.

Lancement local (API et base avec fixtures démarrées, puis le front) :

```bash
cd frontend
npm ci
npx playwright install chromium     # une seule fois
npm run dev                         # dans un autre terminal (http://127.0.0.1:5173)
E2E_ADMIN_PASSWORD="<mot de passe admin>" npm run e2e
```

Les tests PWA ne tournent que sur le front buildé (`npm run build && npm run preview`), avec
`E2E_PWA=1` : le serveur de dev n'expose ni manifeste ni service worker.

Variables : `E2E_ADMIN_PASSWORD` (obligatoire, jamais dans le dépôt), `E2E_ADMIN_EMAIL`
(`admin@example.com` par défaut), `E2E_BASE_URL` (`http://127.0.0.1:5173` par défaut),
`E2E_API_URL` (`http://127.0.0.1:8000/api` par défaut, utilisé par `session.spec.ts`).
En cas d'échec, captures d'écran et traces sont dans `frontend/test-results/`.

En CI, les E2E tournent à la suite des collections d'API, sur le front buildé, dans le job
`Run tests`. Ils **bloquent** : un échec (installation, build, serveur ou test) fait échouer
`Run tests`, donc `CI required checks`, et les déploiements pre-prod et prod ne partent pas.
Playwright refait un essai par test en CI (`retries: 1`).

Analyser un échec :

1. Ouvrir le job `Run tests` de la PR, étape « Run E2E tests (Playwright) » : le test fautif et
   l'assertion sont dans le log.
2. Télécharger l'artifact `playwright-report` (rapport HTML, captures, traces), puis
   `npx playwright show-report <dossier>` ou `npx playwright show-trace <trace.zip>`.
3. Reproduire en local (voir plus haut). Un test qui passe au retry reste signalé « flaky » dans le
   rapport : le corriger plutôt que de relancer le job.
4. Relancer uniquement le job échoué depuis l'onglet Actions (« Re-run failed jobs ») pour écarter
   un incident d'infrastructure (téléchargement du navigateur, par exemple).

Ne jamais désactiver un test ni retirer l'étape pour débloquer une livraison.
