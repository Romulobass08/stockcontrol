#Requires -Version 5.1
[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
Push-Location (Split-Path -Parent $PSScriptRoot)
try {
    & "$PSScriptRoot/Initialize-Local.ps1"
    docker compose up --build --detach --wait --wait-timeout 150
    if ($LASTEXITCODE -ne 0) { throw 'A pilha StockControl nao iniciou.' }
    npm run seed
    if ($LASTEXITCODE -ne 0) { throw 'Seed local nao confirmado.' }
    $demo = Invoke-RestMethod -Uri 'http://localhost:5177/api/auth/demo' -TimeoutSec 10
    if (-not $demo.status -or -not $demo.resultado[0].disponivel) { throw 'Demo local nao confirmada pelo frontend.' }
    Write-Host 'StockControl disponivel em http://localhost:5177'
} finally { Pop-Location }
