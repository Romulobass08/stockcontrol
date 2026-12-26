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
    $demo = Invoke-WebRequest -UseBasicParsing -Uri 'http://localhost:5177/demo' -TimeoutSec 10
    if ($demo.StatusCode -ne 200 -or $demo.Content -notmatch 'id="root"') { throw 'Demo local nao confirmada pelo frontend.' }
    Write-Host 'StockControl disponivel em http://localhost:5177'
} finally { Pop-Location }
