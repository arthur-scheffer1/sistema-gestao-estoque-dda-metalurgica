# Para o PostgreSQL local do projeto.
param([string]$PgBin = $(if ($env:PG_BIN) { $env:PG_BIN } else { "$HOME\.m2\tools\pg-dl\pgsql\bin" }))
$root = Split-Path -Parent $PSScriptRoot
& "$PgBin\pg_ctl.exe" -D (Join-Path $root '.pgdata') stop
