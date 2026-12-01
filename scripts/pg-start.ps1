# Sobe o PostgreSQL local do projeto (dados em .pgdata, porta 5432).
# Uso: .\scripts\pg-start.ps1 [-PgBin "C:\caminho\pgsql\bin"]
param([string]$PgBin = $(if ($env:PG_BIN) { $env:PG_BIN } else { "$HOME\.m2\tools\pg-dl\pgsql\bin" }))
$root = Split-Path -Parent $PSScriptRoot
$data = Join-Path $root '.pgdata'
& "$PgBin\pg_ctl.exe" -D $data -l (Join-Path $data 'pg.log') -o "-p 5432" start
