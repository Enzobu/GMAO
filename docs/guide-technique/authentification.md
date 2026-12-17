# Authentification

L'authentification repose sur un JWT d'accès de courte durée (1 h,
`lexik_jwt_authentication.token_ttl`) et un **refresh token** de 30 jours
(paramètre `refresh_token_ttl`, en secondes), pour des sessions longues sans
ressaisir le mot de passe.

Le frontend stocke les deux jetons dans le `localStorage` et ajoute le JWT
automatiquement aux requêtes API. En cas de réponse `401`, il tente **une seule
fois** de renouveler la session (les requêtes simultanées partagent le même
renouvellement, y compris entre onglets) puis rejoue la requête. Si le
renouvellement est refusé, l'utilisateur est redirigé vers la page de connexion ;
s'il échoue pour une raison réseau ou serveur (hors ligne, 5xx, 429), la session
est conservée.

Les permissions côté interface ne remplacent pas les contrôles côté API.

## Connexion API

La route de connexion est :

```text
POST /api/login
```

Le firewall `login` attend un JSON avec :

```json
{
  "email": "utilisateur@example.com",
  "password": "mot-de-passe"
}
```

En cas de succès, LexikJWTAuthenticationBundle renvoie le JWT, auquel
l'application ajoute le refresh token :

```json
{ "token": "<jwt>", "refresh_token": "<64 caractères hexadécimaux>" }
```

## Refresh token

| Route | Effet |
|---|---|
| `POST /api/token/refresh` | corps `{"refresh_token": "…"}` ; renvoie un nouveau `token` **et** un nouveau `refresh_token` |
| `POST /api/logout` | corps `{"refresh_token": "…"}` ; révoque la session, `204` |

Règles :

- le refresh token est **à usage unique** (rotation) : chaque renouvellement
  consomme le jeton et en émet un nouveau ;
- un jeton déjà utilisé, révoqué ou expiré renvoie `401`. Un jeton **déjà utilisé**
  signale un rejeu ou un vol : toute la session (la chaîne de jetons issue de la
  même connexion) est révoquée ;
- le jeton est un aléa de 256 bits ; seul son hash SHA-256 est stocké en base
  (table `refresh_token`, migration `Version20261217180000`) ;
- un nouveau mot de passe (réinitialisation) révoque toutes les sessions de
  l'utilisateur ; un utilisateur supprimé ne peut plus renouveler ;
- les deux routes sont publiques (firewall `refresh` sans contrôle JWT : un JWT
  expiré envoyé avec ne les fait pas échouer) et limitées à 60 appels par minute
  et par IP (`429` au-delà) ; corps absent ou vide : `422`, JSON invalide : `400` ;
- les lignes expirées sont supprimées à chaque nouvelle connexion.

Choix de stockage : le refresh token reste dans le `localStorage`, comme le JWT
d'accès. Un cookie `HttpOnly` serait plus résistant au XSS mais impose CORS avec
identifiants, `SameSite` et des domaines compatibles entre front et API, ce que la
configuration actuelle (domaines et proxys séparés) ne garantit pas. La rotation
avec détection de rejeu limite l'impact d'un vol ; passer au cookie reste possible
plus tard.

## Firewalls Symfony

La configuration distingue :

- `refresh` (sans contrôle JWT) pour `/api/token/refresh` et `/api/logout` ;
- `login` pour `/api/login` ;
- `api` pour les routes `/api` protégées par JWT ;
- `main` pour les routes web Symfony ;
- `dev` pour les assets/profiler en développement.

## Routes publiques

Les routes publiques sont notamment :

- `/api/login` ;
- `/api/token/refresh` et `/api/logout` ;
- `/api/reset-password` ;
- `/api/docs` ;
- `/login` ;
- `/reset-password`.

Les autres routes API nécessitent un utilisateur authentifié.

## Rôles

Les rôles principaux sont :

- `ROLE_USER` ;
- `ROLE_ADMIN`.

Les contrôles frontend servent à masquer ou désactiver des actions, mais la
source de vérité reste l'API.

## Réinitialisation du mot de passe

Le projet utilise SymfonyCasts ResetPasswordBundle.

Le frontend expose :

- `/reset-password/request` pour demander un lien ;
- `/reset-password/reset/:token` pour définir le nouveau mot de passe.

La configuration mailer doit être valide pour envoyer les emails.
