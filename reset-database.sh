#!/usr/bin/env bash
# Use this script to reset the local development database

# TO RUN ON WINDOWS:
# 1. Install WSL (Windows Subsystem for Linux) - https://learn.microsoft.com/en-us/windows/wsl/install
# 2. Install Docker Desktop or Podman Deskop
# - Docker Desktop for Windows - https://docs.docker.com/docker-for-windows/install/
# - Podman Desktop - https://podman.io/getting-started/installation
# 3. Open WSL - `wsl`
# 4. Run this script - `./reset-database.sh`

# On Linux and macOS you can run this script directly - `./reset-database.sh`

# import env variables from .env.local or .env
ENV_FILE=""
set -a
if [ -f .env.local ]; then
  ENV_FILE=".env.local"
  source .env.local
elif [ -f .env ]; then
  ENV_FILE=".env"
  source .env
fi
set +a

if [ -z "$ENV_FILE" ]; then
  echo "No .env.local or .env file found. Copy .env.example to .env and configure it." >&2
  exit 1
fi

if [ -z "${POSTGRES_URL:-}" ]; then
  echo "POSTGRES_URL is not set. Copy .env.example to .env and configure it." >&2
  exit 1
fi

# postgresql://user:password@host:port/database?params
# Passwords containing ':' work; an unescaped '@' in the password is not supported.
_db_url="${POSTGRES_URL#*://}"
_db_creds="${_db_url%%@*}"
_db_hostpart="${_db_url#*@}"
_db_hostport="${_db_hostpart%%/*}"
_db_rest="${_db_hostpart#*/}"
DB_PASSWORD="${_db_creds#*:}"
DB_NAME="${_db_rest%%\?*}"
case "$_db_hostport" in
*:*) DB_PORT="${_db_hostport##*:}" ;;
*) DB_PORT="5432" ;;
esac
case "${DB_NAME:-}" in
"" | *:* | */*)
  echo "Could not parse POSTGRES_URL. Expected postgresql://user:password@host:port/database" >&2
  exit 1
  ;;
esac
DB_CONTAINER_NAME="$DB_NAME-postgres"

if [ "${_db_creds%%:*}" != "postgres" ]; then
  echo "Warning: the container is created with user 'postgres' but POSTGRES_URL uses another user" >&2
fi

POSTGRES_IMAGE="${POSTGRES_IMAGE:-postgres:17}"

if ! [ -x "$(command -v docker)" ] && ! [ -x "$(command -v podman)" ]; then
  echo -e "Docker or Podman is not installed. Please install docker or podman and try again.\nDocker install guide: https://docs.docker.com/engine/install/\nPodman install guide: https://podman.io/getting-started/installation"
  exit 1
fi

if [ -x "$(command -v docker)" ]; then
  DOCKER_CMD="docker"
elif [ -x "$(command -v podman)" ]; then
  DOCKER_CMD="podman"
fi

if ! "$DOCKER_CMD" info >/dev/null 2>&1; then
  echo "$DOCKER_CMD daemon is not running. Please start $DOCKER_CMD and try again."
  exit 1
fi

if [ -z "$("$DOCKER_CMD" ps -q -a -f "name=$DB_CONTAINER_NAME")" ]; then
  echo "No database container found. Nothing to reset."
  exit 0
fi

_existing_image="$("$DOCKER_CMD" inspect -f '{{.Config.Image}}' "$DB_CONTAINER_NAME" 2>/dev/null || true)"
echo "Existing container '$DB_CONTAINER_NAME' uses image '${_existing_image:-unknown}'"
echo "Removing it also removes its volume: all database data will be lost."
echo "The next ./start-database.sh run will create image '$POSTGRES_IMAGE'"

if [ -n "$("$DOCKER_CMD" ps -q -f "name=$DB_CONTAINER_NAME")" ]; then
  "$DOCKER_CMD" stop "$DB_CONTAINER_NAME"
fi

"$DOCKER_CMD" rm -v "$DB_CONTAINER_NAME"
echo "Database container '$DB_CONTAINER_NAME' and its volume have been removed."
echo "Run ./start-database.sh to create a fresh database."
