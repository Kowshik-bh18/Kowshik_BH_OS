$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$backend = Join-Path $root 'backend'
$pythonVenv = Join-Path $backend '.venv\Scripts\python.exe'
$envFile = Join-Path $root '.env'
$envExample = Join-Path $root '.env.example'

Set-Location $root

if (-not (Get-Command python -ErrorAction SilentlyContinue)) {
    throw 'Python was not found. Install Python 3.11 or newer and add it to PATH.'
}
if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
    throw 'npm was not found. Install Node.js 20 or newer and add it to PATH.'
}

if (-not (Test-Path $pythonVenv)) {
    Write-Host 'Creating the backend virtual environment...'
    python -m venv (Join-Path $backend '.venv')
}

if (-not (Test-Path $envFile)) {
    Copy-Item $envExample $envFile
    Write-Host 'Created .env from .env.example. Add your provider credentials to .env if needed.'
}

Write-Host 'Installing backend dependencies...'
& $pythonVenv -m pip install --upgrade pip
if ($LASTEXITCODE -ne 0) { throw 'Could not upgrade pip in the backend environment.' }
& $pythonVenv -m pip install -r (Join-Path $backend 'requirements.txt')
if ($LASTEXITCODE -ne 0) { throw 'Could not install backend dependencies.' }

Write-Host 'Applying database migrations...'
Push-Location $backend
try {
    & $pythonVenv manage.py migrate
    if ($LASTEXITCODE -ne 0) { throw 'Database migrations failed.' }
    & $pythonVenv manage.py seed_portfolio --skip-github-sync
    if ($LASTEXITCODE -ne 0) { throw 'Portfolio seed data could not be created.' }
} finally {
    Pop-Location
}

if (-not (Test-Path (Join-Path $root 'frontend\node_modules'))) {
    Write-Host 'Installing frontend dependencies...'
    Push-Location (Join-Path $root 'frontend')
    try {
        npm install
        if ($LASTEXITCODE -ne 0) { throw 'Could not install frontend dependencies.' }
    } finally {
        Pop-Location
    }
}

Write-Host ''
Write-Host 'Setup complete. Run .\start.ps1 to launch the frontend and backend.'
