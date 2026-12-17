# Monorepo rules

- The repository holds independent apps: `api/` (PHP), `frontend/` (TypeScript), `docs/` and `testing/`. There is no shared package.
- The contract between `api/` and `frontend/` is the HTTP API: keep the frontend types in `frontend/src/types` and the Bruno and Postman collections aligned with it.
- Respect app boundaries: no imports across apps.
- Run commands from the right folder (`cd frontend && npm ...`, API commands inside the `apache` container).
- Mention which app is affected by a change.
