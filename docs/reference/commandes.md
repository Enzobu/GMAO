# Commandes

## Projet

```bash
make build
make up
make exec
make down
```

## Frontend

```bash
cd frontend
npm install
npm run lint
npm test
npm run build
```

## Documentation

```bash
cd docs
npm install
npm run dev
npm run build
```

## Rappels par e-mail

La crontab du serveur lance chaque nuit la commande suivante, qui envoie les
rappels des interventions planifiées, des contrôles techniques et des plans
d'entretien (voir « Rappels par e-mail » dans le guide des véhicules) :

```bash
docker exec -u www-data gmao-prod-apache php bin/console app:send-reminder
```

Chaque rappel n'est envoyé qu'une fois (table `reminder_notification`).
