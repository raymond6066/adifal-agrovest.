#!/usr/bin/env sh
set -eu

command -v node >/dev/null 2>&1 || { echo "Node.js 22 or newer is required."; exit 1; }
command -v pnpm >/dev/null 2>&1 || { echo "pnpm 10 or newer is required."; exit 1; }
command -v docker >/dev/null 2>&1 || { echo "Docker Engine with Compose is required."; exit 1; }

if [ ! -f .env ]; then
  cp .env.example .env
  echo "Created .env from .env.example. Replace development-only secrets before non-local use."
fi

pnpm install --frozen-lockfile
docker compose up -d --wait postgres redis minio minio-init mailpit
pnpm db:migrate
pnpm db:seed

printf "\nADIFAL AGROVEST local services are ready.\n"
printf "Web: http://localhost:3000\nMailpit: http://localhost:8025\nMinIO: http://localhost:9001\n"
printf "Demo password: AgrovestDemo!2026\n"
printf "Run 'pnpm dev' and, in another terminal, 'pnpm dev:worker'.\n"
