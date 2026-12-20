param(
    [string]$LanIp
)

$ErrorActionPreference = 'Stop'
$mkcert = Get-Command mkcert -ErrorAction SilentlyContinue
if (-not $mkcert) {
    Write-Error "mkcert is not installed. Install mkcert, then run this script again."
    exit 1
}

if (-not $LanIp) {
    $candidates = Get-NetIPAddress -AddressFamily IPv4 |
        Where-Object {
            $_.IPAddress -match '^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)' -and
            $_.IPAddress -ne '127.0.0.1' -and
            $_.InterfaceAlias -notmatch 'Loopback|vEthernet|VMware|VirtualBox|WSL'
        }
    $LanIp = ($candidates | Select-Object -First 1 -ExpandProperty IPAddress)
}
if (-not $LanIp) {
    Write-Error "Could not detect a private IPv4 address. Run with -LanIp <your Wi-Fi IPv4>."
    exit 1
}

$root = Split-Path -Parent $PSScriptRoot
$certDir = Join-Path $root 'certs'
New-Item -ItemType Directory -Force -Path $certDir | Out-Null
$cert = Join-Path $certDir 'little-english-cert.pem'
$key = Join-Path $certDir 'little-english-key.pem'
$rootCa = Join-Path $certDir 'rootCA.pem'

& $mkcert.Source -install
if ($LASTEXITCODE -ne 0) { throw "mkcert -install failed." }
& $mkcert.Source -cert-file $cert -key-file $key 'localhost' '127.0.0.1' $LanIp
if ($LASTEXITCODE -ne 0) { throw "mkcert certificate generation failed." }
$caDir = (& $mkcert.Source -CAROOT).Trim()
$caSource = Join-Path $caDir 'rootCA.pem'
if (-not (Test-Path $caSource)) { throw "mkcert rootCA.pem was not found: $caSource" }
Copy-Item -Force $caSource $rootCa

Write-Host ""
Write-Host "Little English HTTPS certificate created."
Write-Host "LAN IP: $LanIp"
Write-Host "Server certificate: $cert"
Write-Host "Private key: $key"
Write-Host "iPad root certificate to install: $rootCa"
Write-Host "Transfer rootCA.pem to iPad, install the profile, then enable full trust in Certificate Trust Settings."
Write-Host "Start.bat will automatically detect the certificate and start HTTPS."
