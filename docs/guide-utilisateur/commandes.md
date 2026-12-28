# Commandes

La page **Commandes** garde la trace de ce qui a été commandé : chez quel fournisseur, quand, pour quels véhicules, et avec quelle facture.

## Consultation

Tous les utilisateurs connectés peuvent consulter les commandes et télécharger les factures. La liste est triée de la plus récente à la plus ancienne et propose :

- une recherche (numéro de commande, notes, fournisseur, véhicule) ;
- un filtre par **fournisseur** ;
- un filtre par **période** (champs *Du* et *Au*) ;
- une pagination.

La recherche globale (`Ctrl + K`) retrouve aussi les commandes.

## Contenu d'une commande

- **Date** (obligatoire, sans heure) ;
- **Fournisseur** (obligatoire) : choisi dans la liste gérée dans **Configuration** ;
- **Numéro de commande** (facultatif) ;
- **Notes** (facultatif) ;
- **Véhicules concernés** (facultatif, plusieurs possibles) ;
- **Factures** : un ou plusieurs fichiers, comme les autres [documents](./documents.md).

Il n'y a pas de montant ni de lien avec le stock ou les interventions.

## Gestion

Seuls les **administrateurs** peuvent créer, modifier ou supprimer une commande, ajouter ou archiver une facture. Les autres utilisateurs voient le badge **Lecture seule** et aucun bouton d'écriture.

Supprimer une commande la masque de la plateforme ; ses factures sont conservées.

Si aucun fournisseur n'existe encore, le formulaire renvoie vers la page **Configuration** pour en créer un. Voir [Paramètres](../guide-administrateur/parametres.md).
