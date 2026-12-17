# Docker

Le Makefile pilote les commandes Docker principales.

Commandes utiles :

```bash
make build
make up
make exec
make down
```

Le service API est exécuté dans le conteneur `apache`.

## Fichiers Compose

- `docker-compose.yml` : environnement local (fichier env : `.env.local`) ;
- `docker-compose.preprod.yml` : pré-production (fichier env : `.env.preprod`), identique à la production sauf l'image API qui embarque les dépendances de dev (fixtures) ;
- `docker-compose.prod.yml` : environnement production (fichier env : `.env.prod`).

Le choix se fait via `ENV` dans le Makefile (`dev` par défaut). Le compose dev
reprend la structure du compose prod : mêmes variables, même réseau, ports
pilotés par `APACHE_PORT` et `PHPMYADMIN_PORT`.

## Services locaux

En développement, les services principaux sont :

- `database` : MariaDB ;
- `phpmyadmin` : interface base de données ;
- `apache` : API Symfony (sources montées depuis `./api`) ;
- `front` : frontend Vite avec rechargement à chaud (sources montées, port `FRONT_PORT`, 5173 par défaut) ;
- `documentation` : VitePress en mode dev (port `DOCS_PORT`, 5174 par défaut).

Au démarrage, `front` et `documentation` lancent `npm ci` : le premier `make up`
est plus long. Les deux conteneurs tournent avec l'utilisateur de la machine
(`LOCAL_UID` / `LOCAL_GID`, 1000 par défaut ; voir `id -u` et `id -g`) : le
`node_modules` créé dans `frontend/` et `docs/` vous appartient et peut aussi servir
à l'éditeur ou au lint sur la machine. Sous macOS ou Windows, préférez le
`npm run dev` sur la machine (binaires natifs différents dans le conteneur). Lancer `npm run dev` sur la machine reste possible (arrêtez alors
le conteneur correspondant pour libérer le port).

Les données MariaDB sont conservées dans le volume `database_data`.

Ports par défaut visibles dans la configuration locale :

- API Apache : `8000` ;
- phpMyAdmin : `8080`.

## Services production

En production, les services principaux sont :

- `database` ;
- `phpmyadmin` ;
- `apache` ;
- `front` ;
- `documentation`.

Le service `front` construit le frontend avec `VITE_API_URL` et
`VITE_DOCS_URL`.

Le service `documentation` construit le site VitePress depuis `docs/`.

## Volumes persistants

En production, les volumes importants sont :

- données MariaDB ;
- documents uploadés ;
- clés JWT.

Ces volumes ne doivent pas être supprimés pendant un redéploiement standard.

## Commandes utiles

```bash
make build
make up
make logs
make ps
make exec
make down
```

Pour la production :

```bash
make build ENV=prod
make up ENV=prod
make logs ENV=prod
```

## Nettoyage

Les commandes `rm-containers` et `prune` peuvent supprimer des ressources Docker.

Avant de les lancer, vérifiez que les volumes ou images concernés peuvent être
perdus.
