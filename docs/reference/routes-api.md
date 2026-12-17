# Routes API

Les routes API sont préfixées par `/api`.

Route d'authentification :

```text
POST /api/login
POST /api/token/refresh
POST /api/logout
```

`token/refresh` échange un refresh token contre un nouveau couple de jetons et
`logout` révoque la session (voir « Authentification » du guide technique).

Les autres routes sont exposées par API Platform selon les ressources métier
configurées dans l'application.
