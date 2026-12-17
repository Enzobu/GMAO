# =====================
# MAKEFILE - Docker Compose + Symfony
# =====================

SHELL := /bin/bash

.PHONY: help build up down stop restart logs ps exec \
        mep \
        pull rebuild recreate prune \
        rm-containers

# =====================
# CONFIG
# =====================

ENV ?= dev

COMPOSE_DEV  = docker-compose.yml
COMPOSE_PROD = docker-compose.prod.yml
COMPOSE_PREPROD = docker-compose.preprod.yml

ENV_FILE_DEV  = .env.local
ENV_FILE_PROD = .env.prod
ENV_FILE_PREPROD = .env.preprod

ifeq ($(ENV),prod)
COMPOSE_FILE = $(COMPOSE_PROD)
ENV_FILE     = $(ENV_FILE_PROD)
ENV_EXAMPLE  = .env.prod.example
else ifeq ($(ENV),preprod)
COMPOSE_FILE = $(COMPOSE_PREPROD)
ENV_FILE     = $(ENV_FILE_PREPROD)
ENV_EXAMPLE  = .env.preprod.example
else
COMPOSE_FILE = $(COMPOSE_DEV)
ENV_FILE     = $(ENV_FILE_DEV)
ENV_EXAMPLE  = .env.local.example
endif

# Fail early with a clear message instead of a cryptic Compose error.
ifeq ($(wildcard $(ENV_FILE)),)
ifneq ($(MAKECMDGOALS),help)
$(error $(ENV_FILE) not found. Run: cp $(ENV_EXAMPLE) $(ENV_FILE) and fill in the values)
endif
endif

ENV_FILES = --env-file $(ENV_FILE)

DOCKER_COMPOSE = docker compose -f $(COMPOSE_FILE) $(ENV_FILES)

# =====================
# HELP
# =====================

help:
	@echo "Docker / Compose:"
	@echo "  build              Build images ($(ENV))"
	@echo "  up                 Start containers ($(ENV))"
	@echo "  down               Stop + remove containers ($(ENV))"
	@echo "  stop               Stop containers ($(ENV))"
	@echo "  restart            down + up ($(ENV))"
	@echo "  logs               Follow logs ($(ENV))"
	@echo "  ps                 Show containers ($(ENV))"
	@echo "  exec               Bash into apache container ($(ENV))"
	@echo ""
	@echo "Symfony:"
	@echo "  mep                Reset DB + fixtures (DEV ONLY)"
	@echo ""
	@echo "Cleanup:"
	@echo "  rm-containers      down -v ($(ENV))"
	@echo "  prune              Remove dangling images (docker image prune -f)"
	@echo ""
	@echo "Examples:"
	@echo "  make up                (uses .env.local)"
	@echo "  make up ENV=prod       (uses .env.prod)"
	@echo "  make up ENV=preprod    (uses .env.preprod)"
	@echo "  make logs ENV=prod"

# =====================
# DOCKER
# =====================

build:
	$(DOCKER_COMPOSE) --progress=plain build

up:
	$(DOCKER_COMPOSE) up -d

down:
	$(DOCKER_COMPOSE) down

stop:
	$(DOCKER_COMPOSE) stop

restart: down up

logs:
	$(DOCKER_COMPOSE) logs -f

ps:
	$(DOCKER_COMPOSE) ps

exec:
	$(DOCKER_COMPOSE) exec apache /bin/bash

# =====================
# SYMFONY
# =====================

mep:
ifneq ($(ENV),dev)
	@$(MAKE) pull rebuild recreate prune ENV=$(ENV)
else
	$(DOCKER_COMPOSE) exec apache bash -c "\
	composer install && \
	symfony console sass:build && \
	symfony console doctrine:database:drop --force && \
	symfony console doctrine:database:create && \
	symfony console doctrine:migrations:migrate -n && \
	symfony console doctrine:fixtures:load -n && \
	symfony console cache:clear"
endif

pull:
	@git pull

rebuild:
	$(DOCKER_COMPOSE) build --no-cache

recreate:
	$(DOCKER_COMPOSE) up -d --force-recreate

prune:
	docker image prune -f


# =====================
# CLEANUP
# =====================

rm-containers:
	$(DOCKER_COMPOSE) down -v