$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$backend = Join-Path $root 'backend'
$frontend = Join-Path $root 'frontend'
$pythonVenv = Join-Path $backend '.venv\Scripts\python.exe'

if (-not (Test-Path $pythonVenv)) {
    throw 'Backend environment not found. Run .\setup.ps1 first.'
}
if (-not (Test-Path (Join-Path $frontend 'node_modules'))) {
    throw 'Frontend dependencies not found. Run .\setup.ps1 first.'
}
if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
    throw 'npm was not found. Install Node.js and add it to PATH.'
}
foreach ($port in @(8000, 5173)) {
    if (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue) {
        throw "Port $port is already in use. Close the existing service before running .\start.ps1."
    }
}

$backendCommand = "Set-Location -LiteralPath '$backend'; & '$pythonVenv' manage.py runserver 127.0.0.1:8000"
$frontendCommand = "Set-Location -LiteralPath '$frontend'; npm run dev:local"

Start-Process -FilePath 'powershell.exe' -WorkingDirectory $backend -ArgumentList @(
    '-NoExit', '-ExecutionPolicy', 'Bypass', '-Command', $backendCommand
)
Start-Process -FilePath 'powershell.exe' -WorkingDirectory $frontend -ArgumentList @(
    '-NoExit', '-ExecutionPolicy', 'Bypass', '-Command', $frontendCommand
)

Write-Host 'Starting portfolio services...'
Write-Host 'Frontend: http://127.0.0.1:5173'
Write-Host 'Backend:  http://127.0.0.1:8000'
Write-Host 'Admin:    http://127.0.0.1:8000/admin/'
Start-Sleep -Seconds 3
Start-Process 'http://127.0.0.1:5173'
