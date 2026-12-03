# Runs an artisan command against the production database (TiDB Cloud) with the ADMIN login.
#
#   .\tools\production-artisan.ps1 migrate --force
#   .\tools\production-artisan.ps1 db:seed --force
#   .\tools\production-artisan.ps1 migrate:status
#
# Why: the deployed API (backend/.env.production, pasted into Vercel) uses a restricted database user
# that can read and write rows but cannot create or change tables. Migrations need the cluster's admin
# user, which lives only in backend/.env.production.admin on this computer (git-ignored, never sent to
# Vercel). This script reads that file, passes the admin login to artisan through environment variables
# for this one command, and clears them afterwards. Nothing is printed or written to disk.
#
# Set $env:PHP to the php.exe path if `php` is not on PATH.

$ErrorActionPreference = 'Stop'
$backend = Split-Path -Parent $PSScriptRoot
$adminFile = Join-Path $backend '.env.production.admin'
if (-not (Test-Path $adminFile)) {
    throw "backend/.env.production.admin is missing. Create it with DB_USERNAME and DB_PASSWORD of the TiDB admin user (see README, Deploying)."
}
if ($args.Count -eq 0) { throw 'Give an artisan command, for example: migrate --force' }
foreach ($blocked in 'migrate:fresh', 'migrate:reset', 'migrate:refresh', 'db:wipe') {
    if ($args -contains $blocked) { throw "$blocked deletes every table and is blocked here." }
}

$values = @{}
foreach ($line in Get-Content $adminFile) {
    if ($line -match '^\s*(DB_USERNAME|DB_PASSWORD)=(.*)$') { $values[$Matches[1]] = $Matches[2].Trim().Trim('"', "'") }
}
if (-not $values['DB_USERNAME'] -or -not $values['DB_PASSWORD']) {
    throw '.env.production.admin needs DB_USERNAME and DB_PASSWORD.'
}

$php = if ($env:PHP) { $env:PHP } else { 'php' }
$env:DB_USERNAME = $values['DB_USERNAME']
$env:DB_PASSWORD = $values['DB_PASSWORD']
try {
    Push-Location $backend
    # --env=production makes Laravel read .env.production; the variables set above take precedence
    # over the restricted login written there.
    & $php artisan @args --env=production
    $code = $LASTEXITCODE
} finally {
    Pop-Location
    Remove-Item Env:DB_USERNAME, Env:DB_PASSWORD -ErrorAction SilentlyContinue
}
exit $code
