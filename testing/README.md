# Tests d'API (Bruno et Postman)

Deux collections équivalentes qui couvrent **toute l'API** (315 requêtes, 581 assertions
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
| Auth | 7 | login 200/401, `/me` (admin, user, sans token) |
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

## Défauts d'API constatés (non corrigés ici)

Ce ticket ne modifie pas le comportement de l'API. Les scénarios suivants sont nommés
« rejected (known issue: 500, expected 422) » et vérifient seulement que la requête est
**rejetée** (statut ≥ 400) : l'API répond aujourd'hui `500` (violation de contrainte SQL)
au lieu d'un `422`. À durcir le jour où l'API est corrigée.

- `POST /users` : e-mail en double ou invalide.
- `POST /vehicles` : corps vide ou immatriculation en double.
- `POST /addresses` : champs obligatoires manquants.
- `POST /inspection_centers` : adresse manquante.
- `POST /maintenance_types` et `POST /part_types` : nom manquant.
- `POST /vehicle_insurances` : assureur manquant.
- `POST /maintenances` : véhicule manquant. Sans `isExternal`, la création échoue aussi
  en `500` : la collection envoie toujours `isExternal: false`.

Autres comportements à connaître :

- Tout utilisateur authentifié peut **lire** les véhicules, les documents et télécharger
  l'archive d'historique de n'importe quel véhicule (la lecture n'est pas limitée au
  propriétaire). Seules les écritures sont restreintes. Les scénarios le documentent.
- Une validation `PATCH /inspection_centers` avec un téléphone non numérique (`abc`) est
  acceptée et le champ est silencieusement vidé ; les scénarios utilisent un format
  invalide qui déclenche le `422` (`02`).

## Résultats

Exécution complète contre l'API locale (serveur PHP + SQLite, sans Docker), base
réinitialisée avant chaque outil, puis rejouée sans réinitialisation :

| Outil | Requêtes | Tests | Échecs |
|---|---:|---:|---:|
| Bruno CLI 4.4.0 | 315 | 581 | 0 |
| Newman 6.2.3 | 315 | 581 | 0 |

Non exécutées : les suites contre l'API **MariaDB** de `make up` (pas de démon Docker dans
l'environnement où ces collections ont été écrites) et en CI.
