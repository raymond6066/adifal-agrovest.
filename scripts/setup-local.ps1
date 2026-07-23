$ErrorActionPreference = "Stop"

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  throw "Node.js 22 or newer is required."
}
if (-not (Get-Command pnpm -ErrorAction SilentlyContinue)) {
  throw "pnpm 10 or newer is required."
}
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
  throw "Docker Desktop or Docker Engine with Compose is required."
}

if (-not (Test-Path -LiteralPath ".env")) {
  Copy-Item -LiteralPath ".env.example" -Destination ".env"
  Write-Host "Created .env from .env.example. Replace development-only secrets before non-local use."
}

pnpm install --frozen-lockfile
docker compose up -d --wait postgres redis minio minio-init mailpit
pnpm db:migrate
pnpm db:seed

Write-Host ""
Write-Host "ADIFAL AGROVEST local services are ready."
Write-Host "Web: http://localhost:3000"
Write-Host "Mailpit: http://localhost:8025"
Write-Host "MinIO console: http://localhost:9001"
Write-Host "Demo password: AgrovestDemo!2026"
Write-Host "Run 'pnpm dev' and, in another terminal, 'pnpm dev:worker'."
