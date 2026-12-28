# Véhicules

Les véhicules représentent les éléments du parc suivis dans la GMAO.

La section **Véhicules** permet de consulter le parc, créer ou modifier un
véhicule selon les droits, accéder à l'historique, aux assurances, aux contrôles
techniques, aux interventions et aux documents.

## Liste des véhicules

La liste est un tableau (une ligne par véhicule). Cliquez sur le nom pour ouvrir
la fiche. Sur petit écran, certaines colonnes (type, année, kilométrage,
caractéristiques) sont masquées ; elles restent visibles sur la fiche. Elle
affiche :

- le nom du véhicule ;
- le type ;
- le statut ;
- l'immatriculation ;
- l'année ;
- le dernier kilométrage ;
- le carburant ;
- la transmission ;
- la couleur ;
- un badge **Lecture seule** si vous ne pouvez pas modifier le véhicule.

## Filtres disponibles

Vous pouvez filtrer la liste par :

- recherche texte : nom, immatriculation, marque ;
- type de véhicule ;
- statut ;
- droit : tous, modifiables, lecture seule ;
- tri : nom, immatriculation, année récente, kilométrage décroissant.

Le bouton de réinitialisation remet tous les filtres à leur valeur par défaut.

![Liste des véhicules](/images/captures/vehicules-liste.png)

## Statuts de véhicule

Les statuts disponibles sont :

- **Actif** ;
- **Vendu** ;
- **Archivé** ;
- **Inactif** ;
- **Hors service**.

## Créer un véhicule

Depuis la liste, cliquez sur **Ajouter un véhicule**.

Les informations obligatoires sont :

- nom ;
- immatriculation ;
- marque ;
- modèle ;
- statut ;
- couleur ;
- kilométrage.

Les champs complémentaires permettent de renseigner :

- type ;
- année ;
- VIN ;
- moteur ;
- carburant ;
- transmission ;
- date d'achat ;
- prix d'achat.

Les administrateurs peuvent aussi choisir le propriétaire du véhicule.

![Formulaire véhicule](/images/captures/vehicule-formulaire.png)

## Modifier un véhicule

Un véhicule peut être modifié par :

- son propriétaire ;
- un administrateur.

En modification, un utilisateur non administrateur ne peut pas modifier le
kilométrage directement depuis la fiche véhicule. Le kilométrage est mis à jour
par les opérations métier, notamment les interventions terminées et les
contrôles techniques.

## Fiche véhicule

Sur un grand écran, toutes les sections de la fiche sont affichées les unes sous
les autres. Sur téléphone et tablette, elles sont réparties en onglets
(**Général**, **Assurance et CT**, **Interventions**, **Documents**) ; l'onglet
choisi est conservé si vous rechargez la page. Vous pouvez aussi passer d'un
onglet à l'autre en glissant le doigt vers la gauche ou la droite n'importe où
sous les onglets : le contenu suit le doigt et glisse comme un carrousel (sans
effet sur un tableau qui défile latéralement).

La fiche véhicule regroupe :

- identité : nom, marque, modèle, immatriculation, type et statut ;
- caractéristiques : année, VIN, moteur, carburant, transmission, couleur ;
- achat et suivi : date d'achat, prix, kilométrage, propriétaire ;
- dernière assurance ;
- dernier contrôle technique ;
- dernière intervention réalisée ;
- plans d'entretien ;
- documents associés.

Depuis cette fiche, vous pouvez accéder aux listes détaillées :

- **Voir les assurances** ;
- **Voir les contrôles** ;
- **Voir les interventions** ;
- **Ajouter une intervention** si vous avez les droits.

![Fiche véhicule](/images/captures/vehicule-detail.png)

## Plans d'entretien

Un plan d'entretien décrit un entretien récurrent du véhicule, par exemple
« vidange tous les 10 000 km ou 12 mois » ou « liquide de frein tous les
24 mois ». Les plans se gèrent depuis la fiche véhicule, dans le bloc
**Plans d'entretien**, par le propriétaire du véhicule ou un administrateur.

Pour ajouter un plan, cliquez sur **Ajouter un plan** et renseignez :

- le type d'entretien (un seul plan par type et par véhicule) ;
- un intervalle en kilomètres, en mois, ou les deux : l'échéance est atteinte
  dès que l'un des deux est dépassé ;
- facultatif : la date et le kilométrage de la dernière réalisation. S'ils ne
  sont pas renseignés, ils sont repris de la dernière intervention terminée du
  même type, si elle existe.

La prochaine échéance est calculée automatiquement :

- date : dernière réalisation + intervalle en mois ;
- kilométrage : kilométrage de la dernière réalisation + intervalle en
  kilomètres.

Chaque plan affiche un statut :

| Statut | Signification |
|---|---|
| À initialiser | Aucune dernière réalisation connue : l'échéance ne peut pas être calculée. |
| À jour | L'échéance est loin. |
| Bientôt dû | Échéance dans moins de 30 jours ou à moins de 1 000 km. |
| En retard | Date dépassée ou kilométrage actuel du véhicule supérieur à l'échéance. |

### Rappels par e-mail

Le propriétaire du véhicule reçoit un e-mail (envoyé chaque nuit) dans ces cas :

- **1 semaine** puis **48 heures** avant l'échéance en date ;
- **moins de 1 000 km** avant l'échéance en kilométrage (une seule fois par cycle) ;
- **plan en retard** (date ou kilométrage dépassé), une seule fois par cycle.

Un « cycle » est la période entre deux réalisations de l'entretien : une fois
l'entretien refait, le plan peut de nouveau déclencher des rappels. Le
kilométrage utilisé est le dernier kilométrage connu du véhicule : pensez à le
mettre à jour pour recevoir l'alerte kilométrique à temps.

Aucun e-mail n'est envoyé pour un plan supprimé, un véhicule qui n'est pas
« Actif » ou un plan à initialiser.

Quand une intervention d'un type couvert par un plan passe à **Terminé**, le
plan est mis à jour automatiquement (date et kilométrage de la dernière
réalisation). Terminer une intervention plus ancienne que la dernière
réalisation connue ne fait jamais reculer le plan.

Un véhicule ayant au moins un plan en retard n'est plus compté comme « à jour »
sur le tableau de bord. La suppression d'un plan le masque sans effacer de
données.

## Télécharger l'historique

Le bouton **Télécharger l'historique** génère une archive `.zip` contenant
l'historique complet du véhicule.

Le nom du fichier reprend le nom du véhicule et son immatriculation.

## Archiver un véhicule

L'action **Supprimer** archive le véhicule. Elle ne supprime pas définitivement
les données.

Cette action est réservée aux administrateurs.

![Actions administrateur sur un véhicule](/images/captures/admin-vehicule-actions.png)
