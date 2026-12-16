#!/usr/bin/env bash
# Use this script to start a docker container for a local development database

# TO RUN ON WINDOWS:
# 1. Install WSL (Windows Subsystem for Linux) - https://learn.microsoft.com/en-us/windows/wsl/install
# 2. Install Docker Desktop or Podman Deskop
# - Docker Desktop for Windows - https://docs.docker.com/docker-for-windows/install/
# - Podman Desktop - https://podman.io/getting-started/installation
# 3. Open WSL - `wsl`
# 4. Run this script - `./start-database.sh`

# On Linux and macOS you can run this script directly - `./start-database.sh`

usage() {
  cat <<'EOF'
Usage: ./start-database.sh [options]

Starts the local PostgreSQL container described by POSTGRES_URL.

Options:
  -y, --yes   Do not prompt: generate a password and skip optional checks
  -h, --help  Show this help message
EOF
}

ASSUME_YES="${ASSUME_YES:-0}"
while [ $# -gt 0 ]; do
  case "$1" in
  --yes | -y) ASSUME_YES=1 ;;
  -h | --help)
    usage
    exit 0
    ;;
  *)
    echo "Unknown option: $1" >&2
    exit 2
    ;;
  esac
  shift
done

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

if [ "$ENV_FILE" = ".env.local" ]; then
  echo "Warning: drizzle-kit (db:migrate, db:generate, db:check) only reads .env; keeping POSTGRES_URL in .env is recommended" >&2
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

# Function to wait for PostgreSQL to be ready
wait_for_postgres() {
  local container_name=$1
  local max_attempts=30 # 30 seconds max wait
  local attempt=1
  local spinner=('⠋' '⠙' '⠹' '⠸' '⠼' '⠴' '⠦' '⠧' '⠇' '⠏')
  local spinner_idx=0

  echo -n "Waiting for PostgreSQL to be ready... "

  while [ $attempt -le $max_attempts ]; do
    if "$DOCKER_CMD" exec "$container_name" pg_isready -U postgres -d "$DB_NAME" >/dev/null 2>&1; then
      echo -e "\r✓ PostgreSQL is ready! (took ${attempt}s)                    "
      return 0
    fi

    # Show spinner
    echo -ne "\rWaiting for PostgreSQL to be ready... ${spinner[$spinner_idx]} (${attempt}s)"
    spinner_idx=$(((spinner_idx + 1) % ${#spinner[@]}))

    sleep 1
    attempt=$((attempt + 1))
  done

  echo -e "\n✗ ERROR: PostgreSQL failed to become ready after ${max_attempts} seconds"
  echo "Container logs:"
  "$DOCKER_CMD" logs "$container_name" --tail 50
  return 1
}

if ! [ -x "$(command -v docker)" ] && ! [ -x "$(command -v podman)" ]; then
  echo -e "Docker or Podman is not installed. Please install docker or podman and try again.\nDocker install guide: https://docs.docker.com/engine/install/\nPodman install guide: https://podman.io/getting-started/installation"
  exit 1
fi

# determine which docker command to use
if [ -x "$(command -v docker)" ]; then
  DOCKER_CMD="docker"
elif [ -x "$(command -v podman)" ]; then
  DOCKER_CMD="podman"
fi

if ! "$DOCKER_CMD" info >/dev/null 2>&1; then
  echo "$DOCKER_CMD daemon is not running. Please start $DOCKER_CMD and try again."
  exit 1
fi

# Check if container is already running
if [ -n "$("$DOCKER_CMD" ps -q -f "name=$DB_CONTAINER_NAME")" ]; then
  echo "Database container '$DB_CONTAINER_NAME' already running"
  wait_for_postgres "$DB_CONTAINER_NAME" || exit 1
  exit 0
fi

# Check if container exists but is stopped
if [ -n "$("$DOCKER_CMD" ps -q -a -f "name=$DB_CONTAINER_NAME")" ]; then
  "$DOCKER_CMD" start "$DB_CONTAINER_NAME"
  wait_for_postgres "$DB_CONTAINER_NAME" || exit 1
  echo "Existing database container '$DB_CONTAINER_NAME' started"
  exit 0
fi

# Only check port availability when creating a new container
if command -v nc >/dev/null 2>&1; then
  if nc -z localhost "$DB_PORT" 2>/dev/null; then
    echo "Port $DB_PORT is already in use."
    exit 1
  fi
else
  echo "Warning: Unable to check if port $DB_PORT is already in use (netcat not installed)"
  if [ "$ASSUME_YES" = "1" ]; then
    echo "Continuing without the port check because --yes was passed."
  elif [ ! -t 0 ]; then
    echo "Refusing to continue without a port check in a non-interactive shell. Install netcat or pass --yes." >&2
    exit 1
  else
    read -p "Do you want to continue anyway? [y/N]: " -r REPLY
    if ! [[ $REPLY =~ ^[Yy]$ ]]; then
      echo "Aborting."
      exit 1
    fi
  fi
fi

if [ "$DB_PASSWORD" = "password" ]; then
  echo "You are using the default database password"
  if [ "$ASSUME_YES" = "1" ]; then
    echo "Generating a random password because --yes was passed."
  elif [ ! -t 0 ]; then
    echo "Refusing to use the default password in a non-interactive shell; set a password in $ENV_FILE or pass --yes" >&2
    exit 1
  else
    read -p "Should we generate a random password for you? [y/N]: " -r REPLY
    if ! [[ $REPLY =~ ^[Yy]$ ]]; then
      echo "Please change the default password in the $ENV_FILE file and try again"
      exit 1
    fi
  fi
  # Generate a random URL-safe password (base64 alphabet minus '+/' so it is safe in sed and URLs)
  DB_PASSWORD=$(openssl rand -base64 12 | tr '+/' '-_')
  _tmp_file="${ENV_FILE}.tmp.$$"
  sed "s#:password@#:${DB_PASSWORD}@#" "$ENV_FILE" >"$_tmp_file" && mv "$_tmp_file" "$ENV_FILE"
  echo "Generated password written to $ENV_FILE"
fi

"$DOCKER_CMD" run -d \
  --name "$DB_CONTAINER_NAME" \
  -e POSTGRES_USER="postgres" \
  -e POSTGRES_PASSWORD="$DB_PASSWORD" \
  -e POSTGRES_DB="$DB_NAME" \
  -p "${DB_PORT}:5432" \
  "$POSTGRES_IMAGE" || {
  echo "Failed to create the database container." >&2
  exit 1
}

wait_for_postgres "$DB_CONTAINER_NAME" || exit 1
echo "Database container '$DB_CONTAINER_NAME' was successfully created"
