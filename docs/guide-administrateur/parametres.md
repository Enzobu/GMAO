# Configuration

La page **Configuration** permet de gérer les référentiels utilisés par les
formulaires métier.

Elle est accessible uniquement aux administrateurs depuis la barre latérale.

![Page configuration](/images/captures/admin-configuration.png)

## Référentiels disponibles

La page contient quatre panneaux :

- **Types d'entretiens** ;
- **Types de pièces** ;
- **Centres de contrôle technique** ;
- **Fournisseurs**.

Chaque panneau affiche un compteur, une recherche et un bouton **Ajouter**.

## Types d'entretiens

Les types d'entretiens sont utilisés dans les interventions.

![Types d'entretiens](/images/captures/admin-configuration-types-entretiens.png)

Exemples : vidange, pneus, freinage, révision, distribution.

Champs disponibles :

- nom, obligatoire ;
- description.

![Formulaire de type de configuration](/images/captures/admin-configuration-type-formulaire.png)

Lorsqu'un type est supprimé, il n'est plus proposé dans les formulaires, mais il
reste visible sur les interventions existantes.

## Types de pièces

Les types de pièces structurent le stock.

![Types de pièces](/images/captures/admin-configuration-type-pieces.png)

Exemples : filtre à huile, pneu, plaquette de frein, batterie.

Champs disponibles :

- nom, obligatoire ;
- description.

La suppression peut être refusée si des lignes de stock utilisent encore ce
type.

## Fournisseurs

Les fournisseurs sont proposés dans le formulaire de [commande](../guide-utilisateur/commandes.md). Aucun fournisseur n'est créé par défaut : la liste se remplit à la main.

Champ disponible :

- nom, obligatoire et unique.

La suppression est refusée si une commande utilise encore le fournisseur.

## Centres de contrôle technique

Les centres sont proposés dans le formulaire de contrôle technique.

![Centres de contrôle technique](/images/captures/admin-configuration-centres.png)

Champs disponibles :

- nom, obligatoire ;
- téléphone ;
- email ;
- adresse, obligatoire ;
- complément ;
- code postal, obligatoire ;
- ville, obligatoire ;
- pays, obligatoire.

Le téléphone est formaté automatiquement sur 10 chiffres. Le code postal accepte
uniquement des chiffres et est limité à 5 caractères.

![Formulaire centre de contrôle](/images/captures/admin-centre-controle-formulaire.png)

Quand un centre est supprimé, il n'est plus proposé dans les formulaires, mais
reste visible sur les contrôles techniques existants.

## Recherche

Chaque panneau possède sa propre recherche :

- nom ou description pour les types d'entretiens et types de pièces ;
- nom, contact ou adresse pour les centres de contrôle technique.

Le compteur affiche le nombre d'éléments filtrés lorsque la recherche est
active.

## Statuts

Les éléments peuvent apparaître avec un badge :

- **Actif** ;
- **Supprimé**.

Les éléments supprimés ne proposent plus les actions de modification ou de
suppression.

![Confirmation de suppression d'un référentiel](/images/captures/admin-configuration-suppression.png)

## Bonnes pratiques

- Vérifier qu'un référentiel n'existe pas déjà avant de le créer.
- Utiliser des noms courts et homogènes.
- Renseigner les descriptions quand elles clarifient l'usage métier.
- Éviter de supprimer un référentiel utilisé par des données existantes.
