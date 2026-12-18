# Docker rules

## General

- Keep Docker configurations simple, explicit, and production-friendly.
- Do not add the `version` attribute in Docker Compose files.
- Always add `restart: unless-stopped` to services unless explicitly requested otherwise.
- Do not expose unnecessary ports.
- Do not hardcode secrets, passwords, tokens, or private keys.
- Use environment variables for credentials and environment-specific values.
- Prefer `.env.example` for documenting required variables.
- Do not commit real `.env` files.

## Docker Compose

- Production persists data with bind mounts under `/etc/dokploy_volumes/GMAO/...` (the folder must belong to the user of the image, e.g. `mysql` for MariaDB). The local `docker-compose.yml` uses a named volume for the database.
- Pre-prod and prod use `docker-compose.prod.yml` (`api/Dockerfile.prod`, no dev dependencies); the local stack uses `docker-compose.yml`.
- Use clear service names.
- Keep containers single-purpose.
- Keep `container_name`: documentation and server commands rely on it (`docker exec -u www-data gmao-prod-apache ...`).
- Add healthchecks for databases and critical services when useful.
- Use `depends_on` carefully; do not assume it waits for app readiness unless healthchecks are configured.

## Dockerfiles

- Prefer small and stable base images.
- Use multi-stage builds when it reduces final image size or separates build/runtime dependencies.
- Do not install unnecessary packages.
- Keep layer caching in mind by copying dependency files before source files.
- Do not run production containers as root when the image and project allow a non-root user.
- Do not copy secrets into images.

## Networking

- Do not publish internal service ports unless they need to be accessed from outside Docker.
- Prefer internal Docker networks for service-to-service communication.
- Do not expose databases publicly unless explicitly requested and protected.

## Production

- Production Compose files must avoid development-only mounts and commands.
- Production services must use stable commands and explicit environment variables.
- Logs should go to stdout/stderr unless the project already uses another logging strategy.
