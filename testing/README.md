# Tests d'API (Bruno et Postman)

Deux collections équivalentes, un environnement chacune (`gmao_local`) :

```text
testing/
├── bruno/      # OpenCollection YAML (Bruno)
└── postman/    # Collection v2.1 + environnement
```

Couverture actuelle : l'authentification (`/login`, `/me`) et la ressource
`maintenance_plans` (17 scénarios identiques dans les deux outils : création,
doublon 409, validation 422, 401, 403 non-propriétaire, lecture, mise à jour,
suppression logique). Les autres ressources seront complétées dans un ticket
dédié : les requêtes `Vehicle` et `Interventions` de Bruno sont des esquisses
sans assertions.

## Prérequis

1. Lancer l'API : `make up`.
2. Charger les fixtures : `make mep` (réservé au développement). Les véhicules
   des fixtures appartiennent à l'administrateur ; l'utilisateur simple
   (`user@example.com`) sert aux scénarios 403.
3. Renseigner les mots de passe des fixtures dans l'environnement
   (`adminPassword`, `userPassword`). Ils ne sont pas commités.

## Variables

| Variable | Rôle |
|---|---|
| `baseUrl` | URL de l'API avec son préfixe (`http://localhost:8000/api`) |
| `adminEmail` / `adminPassword` | compte administrateur des fixtures |
| `userEmail` / `userPassword` | compte utilisateur simple des fixtures |
| `vehicleId` / `maintenanceTypeId` | véhicule et type d'entretien utilisés (1 par défaut) |
| `adminAccessToken` / `userAccessToken` | remplis par les requêtes de login, jamais commités |
| `planId` | rempli par le scénario de création |

Le dossier `Auth` doit s'exécuter avant les autres : il récupère les tokens
(en mémoire côté Bruno avec `bru.setVar`, jamais écrits dans un fichier).

## Bruno

Ouvrir `testing/bruno` dans Bruno, choisir l'environnement `gmao_local`, puis
lancer le dossier `Auth` suivi de `MaintenancePlans` (ou la collection entière).
En ligne de commande :

```bash
cd testing/bruno
bru run --env gmao_local
```

## Postman

Importer `testing/postman/gmao.postman_collection.json` et
`testing/postman/gmao_local.postman_environment.json`, sélectionner
l'environnement `gmao_local`, puis lancer la collection (Runner). Avec Newman :

```bash
newman run testing/postman/gmao.postman_collection.json \
  -e testing/postman/gmao_local.postman_environment.json
```

Les mots de passe peuvent être passés avec
`--env-var adminPassword=... --env-var userPassword=...`.
