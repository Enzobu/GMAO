# API

L'API est basée sur Symfony et API Platform.

Les routes API Platform sont préfixées par `/api`. La route de connexion JWT est
`/api/login`.

Les entités exposées utilisent des groupes de sérialisation et peuvent être
complétées par des state processors pour gérer les règles métier.

## Stack

- PHP `>=8.2` ;
- Symfony `7.2` ;
- API Platform `4` ;
- Doctrine ORM ;
- MariaDB ;
- LexikJWTAuthenticationBundle ;
- SymfonyCasts ResetPasswordBundle ;
- PHPUnit `12`.

## Ressources métier

Les principales ressources API sont :

- utilisateurs ;
- véhicules ;
- assurances véhicule ;
- contrôles techniques ;
- interventions ;
- pièces utilisées sur intervention ;
- stock ;
- types de pièces ;
- types d'entretiens ;
- plans d'entretien (`/api/maintenance_plans`) ;
- centres de contrôle technique ;
- fournisseurs (`/api/suppliers`) et commandes (`/api/purchase_orders`) ;
- documents ;
- adresses.

### Commandes et fournisseurs

- Écriture (création, modification, suppression) **réservée aux administrateurs** ;
  lecture pour tout utilisateur connecté.
- Une commande porte une date (sans heure), un fournisseur, un numéro et des notes
  optionnels, des véhicules optionnels et ses factures, qui sont des documents
  (`/api/purchase_orders/{id}/documents`). Il n'y a pas de montant.
- Liste des commandes : tri par date décroissante, pagination, filtres `supplier`
  (identifiant), `dateFrom` / `dateTo` (`AAAA-MM-JJ`, les dates invalides sont ignorées)
  et `search` (numéro, notes, fournisseur, véhicule).
- Supprimer un fournisseur utilisé par une commande renvoie `409`. Supprimer une
  commande ou un fournisseur est une suppression douce.
- La table s'appelle `purchase_order` (et l'entité `PurchaseOrder`) car `ORDER` est un mot réservé SQL.
- Aucun fournisseur n'est créé par défaut, ni par les fixtures.

## Sécurité des opérations

Les opérations API Platform déclarent leurs règles de sécurité au niveau des
entités.

Schéma général :

- lecture : utilisateurs connectés ;
- création/modification métier : utilisateur autorisé ou administrateur selon
  la ressource ;
- suppression : souvent réservée à l'administrateur ;
- configuration : administrateur.

Les expressions de sécurité sont centralisées dans le code PHP, notamment pour
les règles du type administrateur ou propriétaire.

## State processors

Les processors dans `api/src/ApiPlatform/State/` portent la logique métier
associée aux écritures.

Exemples de responsabilités :

- suppression logique ;
- validation de droits métier ;
- gestion des effets de bord sur le stock ;
- gestion des règles liées aux véhicules ;
- formatage ou enrichissement avant persistance.

Avant de modifier une entité exposée, vérifiez toujours son processor.

## Plans d'entretien

`MaintenancePlan` décrit un entretien récurrent par véhicule et par type
d'entretien (intervalle en km et/ou en mois, dernière réalisation).

- Lecture : utilisateurs connectés. Création, modification et suppression :
  propriétaire du véhicule ou administrateur (vérifié par le processor).
- La suppression est logique (`isDeleted`). L'unicité d'un plan actif par
  véhicule et par type est vérifiée par le processor (409 en cas de doublon) :
  une contrainte SQL unique empêcherait de recréer un plan après suppression.
- Le véhicule et le type ne sont modifiables qu'à la création.
- `nextDueAt`, `nextDueMileage` et `status` sont calculés à la lecture. Le
  statut est « bientôt dû » à 30 jours ou 1 000 km (constantes de l'entité).
- `MaintenancePlanManager` met à jour le plan quand une intervention du même
  type est terminée (jamais en arrière dans le temps) et recopie les échéances
  sur l'intervention. Ces champs (`nextDueAt`, `nextDueMileage`) sont en
  lecture seule sur l'API des interventions.
- Les dates d'une intervention (`plannedAt`, `startedAt`, `finishedAt`, `nextDueAt`) sont
  des **dates sans heure** (colonnes `DATE`, #173). L'API accepte `2027-05-01` ou un format
  avec heure (l'heure est ignorée) et renvoie `2027-05-01T00:00:00+00:00`, comme les autres
  dates (achat, assurance...). `createdAt` / `updatedAt` gardent l'heure en base.
- Le dashboard compte un véhicule comme en retard si un de ses plans l'est, et
  liste dans `upcoming` les plans « bientôt dus » ou en retard (type
  `maintenance_plan`, mêmes règles que `computeStatus()`). `upcoming` contient
  au plus 20 éléments, triés par date ; `stats.alerts` en donne le total.
- Chaque élément de `upcoming` et `recentActivity` porte `id` et `vehicleId` : le front
  s'en sert pour ouvrir la fiche (intervention, contrôle technique, assurance, ou
  l'onglet Interventions du véhicule pour un plan d'entretien).

## Pagination et formats

API Platform est configuré avec :

- pagination par défaut à 12 éléments ;
- pagination client autorisée ;
- maximum à 36 éléments ;
- formats JSON et JSON-LD.

## Documentation API

La documentation API Platform est publique sous `/api/docs`.

L'accès aux autres routes `/api` nécessite un JWT valide, sauf les routes
explicitement publiques.
