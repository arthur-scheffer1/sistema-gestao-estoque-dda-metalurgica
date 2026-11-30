# Para a instância MySQL local do projeto (porta 3307).
$conn = Get-NetTCPConnection -LocalPort 3307 -State Listen -ErrorAction SilentlyContinue
if (-not $conn) { Write-Host 'MySQL do projeto não está rodando.'; exit 0 }
Stop-Process -Id $conn[0].OwningProcess
Write-Host 'MySQL do projeto parado.'
