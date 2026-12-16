# Documents

Les documents peuvent être associés aux principales ressources de l'application.

Ils servent à conserver les justificatifs, factures, attestations, rapports,
photos ou tout autre fichier utile au suivi.

## Ressources compatibles

Un panneau **Documents** est disponible sur :

- les véhicules ;
- les assurances ;
- les contrôles techniques ;
- les interventions ;
- les lignes de stock ;
- le profil utilisateur.

## Ajouter un document depuis une fiche

Si vous avez les droits, cliquez sur **Ajouter un document** dans le panneau
Documents.

![Panneau documents](/images/captures/documents-panneau.png)

Champs disponibles :

- fichier, obligatoire ;
- nom affiché, obligatoire ;
- description.

Le nom est prérempli à partir du nom du fichier, mais il peut être modifié avant
l'enregistrement.

## Ajouter des documents à la création

Certains formulaires permettent d'ajouter des documents directement à la
création :

- assurance ;
- contrôle technique ;
- intervention ;
- ligne de stock.

Dans ce cas, les documents sélectionnés sont attachés à la ressource après son
enregistrement.

La modification d'une ressource existante ne réaffiche pas toujours les champs
d'ajout initial. Utilisez alors le panneau **Documents** de la fiche.

## Limite de taille

La taille maximale d'un document est de **20 Mo**.

Au-delà de **8 Mo**, une confirmation vous prévient que le document peut être
plus long à importer et occuper davantage d'espace. Vous pouvez alors le
compresser ou choisir de l'importer quand même.

Si un PDF est trop volumineux, l'application propose un lien vers un outil de
compression PDF.

## Consulter un document

Chaque document propose :

- **Voir** : ouvre l'aperçu dans une fenêtre ;
- **Télécharger** : télécharge le fichier original ;
- **Modifier** : modifie le nom ou la description si vous avez les droits ;
- **Archiver** : masque le document si vous avez les droits de suppression.

Les PDF sont affichés dans un lecteur intégré, utilisable sur ordinateur et
mobile, sans dépendre du lecteur PDF du navigateur. Les pages se parcourent en
défilement vertical. La barre d'outils permet de :
- passer à la page précédente ou suivante, ou saisir un numéro de page ;
- augmenter ou réduire le zoom, puis revenir à l'ajustement à la largeur ;
- télécharger le document original et fermer l'aperçu.

Sur mobile, le lecteur occupe tout l'écran. Il est également possible d'utiliser
deux doigts pour modifier le zoom. Seules les pages proches de la zone visible
sont dessinées pour préserver la mémoire du téléphone.

Les images restent affichées dans l'aperçu. Les autres types de fichiers peuvent
être ouverts dans un nouvel onglet ou téléchargés.

![Aperçu document](/images/captures/document-apercu.png)

![Actions administrateur sur les documents](/images/captures/admin-document-actions.png)

## Accès sécurisé

L'accès aux fichiers est authentifié.

Les fichiers ne sont pas servis comme des URL publiques : l'application les
récupère via une requête sécurisée puis les affiche ou les télécharge.

Si un document ne s'ouvre pas, reconnectez-vous puis réessayez.
