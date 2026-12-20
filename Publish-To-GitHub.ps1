$ErrorActionPreference = 'Stop'
$RepoUrl = 'https://github.com/reboot87/learn-english.git'
$Branch = 'main'
$CommitMessage = 'Release Little English v2.13.3'
$GitName = 'reboot87'
$GitEmail = 'lilongwei6666@163.com'

function Fail([string]$Message) {
    Write-Host "ERROR: $Message" -ForegroundColor Red
    exit 1
}

Set-Location -LiteralPath $PSScriptRoot

if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    Fail 'Git is not installed. Install Git for Windows, then run this script again.'
}

$gitVersion = git --version
Write-Host "Using $gitVersion"

# Avoid accidentally publishing local credentials or machine-specific settings.
$forbidden = @(
    'config-azure-speech.ps1',
    '.env', '.env.local', '.env.production',
    'azure-speech.key', 'credentials.json'
)
foreach ($name in $forbidden) {
    if (Test-Path -LiteralPath (Join-Path $PSScriptRoot $name)) {
        Fail "Sensitive/local file detected: $name. Remove it before publishing. The example config is safe to commit."
    }
}

if (-not (Test-Path -LiteralPath (Join-Path $PSScriptRoot '.git'))) {
    git init -b $Branch
    if ($LASTEXITCODE -ne 0) { Fail 'git init failed.' }
}

$existingRemote = git remote get-url origin 2>$null
if ($LASTEXITCODE -eq 0 -and $existingRemote -and $existingRemote.Trim() -ne $RepoUrl) {
    Fail "The origin remote points to '$existingRemote', not the expected repository. No push was attempted."
}
if (-not $existingRemote) {
    git remote add origin $RepoUrl
    if ($LASTEXITCODE -ne 0) { Fail 'Could not configure the origin remote.' }
}

# This release is intended to initialize the currently empty GitHub repository.
$remoteMain = git ls-remote --heads origin $Branch
if ($LASTEXITCODE -ne 0) {
    Fail 'Cannot access GitHub. Sign in through Git Credential Manager when prompted, then rerun this script.'
}
if ($remoteMain) {
    Fail 'GitHub main already contains commits. Refusing to overwrite it; fetch and reconcile the remote before publishing.'
}

if (-not (git config user.name)) {
    git config user.name $GitName
    if ($LASTEXITCODE -ne 0) { Fail 'Could not set the local Git author name.' }
}
if (-not (git config user.email)) {
    git config user.email $GitEmail
    if ($LASTEXITCODE -ne 0) { Fail 'Could not set the local Git author email.' }
}

# Ignore common local-only and secret-bearing files.
$gitignore = @'
.env
.env.*
!.env.example
config-azure-speech.ps1
azure-speech.key
credentials.json
__pycache__/
*.py[cod]
.DS_Store
Thumbs.db
'@
if (-not (Test-Path -LiteralPath (Join-Path $PSScriptRoot '.gitignore'))) {
    Set-Content -LiteralPath (Join-Path $PSScriptRoot '.gitignore') -Value $gitignore -Encoding UTF8
}

git add -A
if ($LASTEXITCODE -ne 0) { Fail 'git add failed.' }

$staged = git diff --cached --name-only
if (-not $staged) { Fail 'There are no files staged for the initial commit.' }
Write-Host "Files staged: $($staged.Count)"

git commit -m $CommitMessage
if ($LASTEXITCODE -ne 0) { Fail 'git commit failed.' }

git push -u origin $Branch
if ($LASTEXITCODE -ne 0) {
    Fail 'Push failed. Your commit remains local. Check the GitHub sign-in prompt/network and rerun git push -u origin main.'
}

Write-Host ''
Write-Host 'SUCCESS: Little English v2.13.3 was pushed to GitHub.' -ForegroundColor Green
Write-Host 'Repository: https://github.com/reboot87/learn-english'
Write-Host "Branch: $Branch"
Write-Host 'The first push may open Git Credential Manager for GitHub sign-in.'
