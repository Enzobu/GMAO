# Déploiement

Le workflow CI contient les étapes de déploiement pré-production et production.

La pré-production est déclenchée depuis la branche dédiée. La production est
déclenchée par tag selon la configuration GitHub Actions.

Avant un déploiement, vérifiez les migrations, les variables d'environnement et
les dépendances aux documents uploadés.

## Images production

Le fichier `docker-compose.prod.yml` construit :

- l'API avec `api/Dockerfile.prod` ;
- le frontend avec `frontend/Dockerfile.prod` ;
- la documentation avec `docs/Dockerfile.prod`.

Le frontend reçoit les arguments de build :

- `VITE_API_URL` ;
- `VITE_DOCS_URL`.

## Services production

Les services déclarés sont :

- `database` ;
- `phpmyadmin` ;
- `apache` ;
- `front` ;
- `documentation`.

Les ports sont pilotés par les variables d'environnement.

## Volumes critiques

Les volumes critiques concernent :

- la base MariaDB ;
- les documents uploadés ;
- les clés JWT.

Ces emplacements doivent être sauvegardés et conservés entre les déploiements.

## Pré-production

Le job `deploy-pre-prod` est exécuté à chaque push sur la branche `dev` (donc à chaque
merge d'une PR), une fois la CI verte. La branche `pre-prod` n'est plus utilisée.

Il appelle l'API Dokploy de l'environnement de pré-production avec les secrets
GitHub correspondants.

La compose Dokploy de pré-production doit pointer sur **`docker-compose.preprod.yml`**
et sur la branche `dev`. Ce fichier reprend les services de la production
(`APP_ENV=prod`, mêmes volumes, mêmes images front et documentation), mais construit
l'API avec les dépendances de dev (argument de build `COMPOSER_DEV_FLAG` vide), ce
qui fournit `doctrine:fixtures:load`. La production, elle, garde `--no-dev`.

Variables propres à la pré-production (voir `.env.preprod.example`) :

- `LOAD_DATAFIXTURES` : `none` par défaut ; `all` ou `user_only` seulement pour une
  exécution manuelle des fixtures ;
- `FIXTURES_PASSWORD` : mot de passe des comptes de démonstration. **À renseigner**
  dès que la pré-production est joignable depuis Internet : sans cela, les fixtures
  utilisent le mot de passe par défaut, lisible dans le dépôt.

### Première mise en route

1. Le dossier de données MariaDB doit appartenir à l'utilisateur `mysql` de l'image
   (uid affiché par `docker run --rm --entrypoint id mariadb:11.8.5-ubi9 mysql`) :
   `chown -R <uid>:<uid> /etc/dokploy_volumes/GMAO/database_data`.
2. Déployer, puis appliquer les migrations (rien ne migre tout seul) :
   `docker exec -u www-data <projet>-apache php bin/console doctrine:migrations:migrate -n`.
3. Charger les fixtures **à la demande**. L'application reste en `prod` ; seule cette
   commande tourne en `dev`, ce qui active le bundle de fixtures :

```bash
docker exec -u www-data -e APP_ENV=dev -e LOAD_DATAFIXTURES=all <projet>-apache \
  php bin/console doctrine:fixtures:load --append -n
```

`--append` évite de purger la base. Sans lui, la commande vide toutes les tables :
ne l'utilisez jamais sur une base qui contient des données à garder. Ne chargez
jamais de fixtures en production (le bundle n'y est de toute façon pas installé).

## Production

Le job `deploy-prod` est exécuté lors d'un push de tag.

Il appelle l'API Dokploy de production avec les secrets GitHub correspondants.

## Checklist avant déploiement

- CI verte ;
- Quality Gate SonarQube validée ;
- migrations Doctrine vérifiées (voir « Migrations de base de données ») ;
- nouvelle table ou colonne : une migration versionnée est livrée avec le code,
  jamais de `doctrine:schema:update` en production ;
- variables d'environnement à jour ;
- volumes documents et JWT présents ;
- URL frontend/API/docs cohérentes ;
- sauvegarde récente disponible.

## Commandes sur le serveur de production

Les commandes Symfony se lancent dans le conteneur `gmao-prod-apache`, **toujours
avec `-u www-data`** (Apache tourne sous cet utilisateur) :

```bash
docker exec -u www-data gmao-prod-apache php bin/console doctrine:migrations:status
docker exec -u www-data gmao-prod-apache php bin/console doctrine:migrations:migrate
docker exec -u www-data gmao-prod-apache php bin/console cache:clear --env=prod
```

Sans `-u www-data`, `docker exec` s'exécute en root : les fichiers de
`var/cache/prod` appartiennent alors à root, Apache ne peut plus y écrire et toutes
les requêtes échouent en erreur 500 (`Permission denied`). La page de connexion
peut alors afficher un faux « Identifiants invalides ».

Réparation si le cache a été créé en root :

```bash
docker exec gmao-prod-apache chown -R www-data:www-data /var/www/var
docker exec -u www-data gmao-prod-apache sh -c 'rm -rf /var/www/var/cache/prod && php bin/console cache:warmup --env=prod'
```

## Migrations de base de données

Le schéma est géré par des migrations Doctrine versionnées (`api/migrations/`).
La migration `Version20261217100000` est la **baseline** : le schéma de la 1.5.2.
Ne modifiez jamais une migration déjà livrée, ajoutez-en une nouvelle.

### Créer une migration (développement)

Après avoir modifié une entité, dans le conteneur `apache` (base de dev à jour) :

```bash
php bin/console doctrine:migrations:diff
php bin/console doctrine:migrations:migrate
php bin/console doctrine:schema:validate --skip-sync
```

Relisez le SQL généré, il doit contenir uniquement ce que vous attendez (pas de
`DROP` involontaire). Pour un changement destructif, procédez en plusieurs
releases : ajouter (expand), migrer les données, puis supprimer (contract).
Les DDL MariaDB ne sont pas transactionnels : une migration interrompue peut
laisser la base à moitié modifiée, d'où la sauvegarde obligatoire.

### Appliquer en préproduction / production

1. **Sauvegarde** de la base, vérifiée (taille non nulle). La sauvegarde
   automatique est désactivée en production : faites-la à la main.
2. Déployer le code (merge sur `dev` pour la préproduction, ou tag en production).
3. Lancer la migration, toujours en `www-data` :

```bash
docker exec -u www-data gmao-prod-apache php bin/console doctrine:migrations:status
docker exec -u www-data gmao-prod-apache php bin/console doctrine:migrations:migrate --dry-run
docker exec -u www-data gmao-prod-apache php bin/console doctrine:migrations:migrate
docker exec -u www-data gmao-prod-apache php bin/console doctrine:schema:validate --skip-sync
```

`--skip-sync` : sur MariaDB 11.8, la partie « synchronisation » de
`doctrine:schema:validate` signale à tort des différences (`CHANGE col col` au type
identique, collation `uca1400`), y compris juste après un `schema:update`. Ne vous
fiez pas à ce rapport ; la CI compare les définitions réelles des tables.

Le code est déployé avant la migration : prévoir qu'une migration soit
**rétrocompatible** (ancien code + nouveau schéma) ou la lancer immédiatement
après le déploiement.

### Première utilisation sur une base existante

La baseline ne modifie jamais une base qui a déjà le schéma : si les 17 tables
existent, elle est ignorée (`baseline skipped`) et simplement enregistrée comme
exécutée. Si seules certaines tables existent, elle s'arrête avec une erreur
(base partiellement initialisée) : ne forcez rien, vérifiez le schéma à la main.

### Retour arrière

Les migrations ne sont pas réversibles par défaut (la baseline ne l'est jamais).
Le retour arrière réaliste est la **restauration de la sauvegarde** faite avant la
migration, avec le code de la version précédente.
