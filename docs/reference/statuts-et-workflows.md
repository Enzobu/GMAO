# Statuts et workflows

Cette page liste les statuts métier de l'application et les règles associées.
Les valeurs techniques sont celles des enums PHP de `api/src/Enum/`.

## Statuts d'un véhicule

Enum : `VehicleStatusEnum`.

| Valeur API | Libellé |
|---|---|
| `active` | Actif |
| `inactive` | Inactif |
| `out_of_service` | Hors service |
| `sold` | Vendu |
| `archived` | Archivé |

Règle connue : le dashboard ne prend en compte que les véhicules au statut
`active` pour ses indicateurs (par exemple les véhicules en retard).

## Statuts d'une intervention

Enum : `MaintenanceStatusEnum`.

| Valeur API | Libellé |
|---|---|
| `todo` | À faire |
| `in_progress` | En cours |
| `completed` | Terminé |
| `cancelled` | Abandonné |

Règles appliquées par l'API (`MaintenanceStateProcessor`) :

- pour passer une intervention à `completed`, la **date de fin** et le
  **kilométrage** sont obligatoires ;
- tant que l'intervention n'est pas `completed`, la date de fin et le
  kilométrage sont remis à vide ;
- le kilométrage saisi peut déclencher un avertissement de cohérence, que seul
  un administrateur peut forcer.

Règle du dashboard : un véhicule est considéré **en retard** si une
intervention `todo` ou `in_progress` a une date planifiée dépassée, ou si une
intervention `completed` a une prochaine échéance (`nextDueAt`) dépassée.

## Résultat d'un contrôle technique

Enum : `InspectionResultEnum`.

| Valeur API | Libellé |
|---|---|
| `pass` | Favorable |
| `counter_visit` | Contre-visite |
| `fail` | Défavorable |

Règles de validation :

- un résultat **autre que favorable** exige une date limite de contre-visite ;
- un résultat **favorable** interdit de renseigner une date limite de
  contre-visite.

## Transitions

L'API n'impose pas de graphe de transitions entre statuts : seules les règles
ci-dessus sont vérifiées. Les droits de modification dépendent du rôle et du
propriétaire du véhicule (voir le [guide administrateur](../guide-administrateur/roles-et-droits.md)).
