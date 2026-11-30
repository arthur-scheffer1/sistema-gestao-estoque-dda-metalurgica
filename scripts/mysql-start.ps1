# Sobe a instância MySQL 8 local do projeto (porta 3307, dados em .mysql/data).
# Não precisa de administrador e não interfere em outros MySQL da máquina.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$ini = Join-Path $root '.mysql\my.ini'
$mysqld = 'C:\Program Files\MySQL\MySQL Server 8.0\bin\mysqld.exe'

if (Get-NetTCPConnection -LocalPort 3307 -State Listen -ErrorAction SilentlyContinue) {
  Write-Host 'MySQL do projeto já está rodando na porta 3307.'
  exit 0
}
Start-Process -FilePath $mysqld -ArgumentList "--defaults-file=`"$ini`"" -WindowStyle Hidden
for ($i = 0; $i -lt 30; $i++) {
  Start-Sleep -Milliseconds 500
  if (Get-NetTCPConnection -LocalPort 3307 -State Listen -ErrorAction SilentlyContinue) {
    Write-Host 'MySQL do projeto iniciado na porta 3307.'
    exit 0
  }
}
Write-Error "MySQL não subiu. Veja o log em $root\.mysql\mysql.log"
