$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$rootPrefix = $root.TrimEnd([IO.Path]::DirectorySeparatorChar) + [IO.Path]::DirectorySeparatorChar
$required = @(
  'index.html','assets/models/benny_rigged.glb','assets/models/benny.glb',
  'assets/models/rabbit.glb','assets/models/duck.glb','assets/models/bird.glb',
  'assets/characters/benny/benny_front.png','assets/backgrounds/animal_forest_background.png'
)
$missing = @($required | Where-Object { -not (Test-Path (Join-Path $root $_) -PathType Leaf) })
if ($missing.Count -gt 0) {
  Write-Host 'Missing required assets:' -ForegroundColor Red
  $missing | ForEach-Object { Write-Host " - $_" }
  Read-Host 'Press Enter to exit'
  exit 2
}

$listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Any, 8765)
try { $listener.Start() } catch {
  Write-Host "Cannot start local server on port 8765: $($_.Exception.Message)" -ForegroundColor Red
  Read-Host 'Press Enter to exit'
  exit 3
}
$ip = (Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
  Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254*' } |
  Select-Object -First 1 -ExpandProperty IPAddress)
Write-Host '============================================' -ForegroundColor Cyan
Write-Host '       Little English - Local Launcher' -ForegroundColor Cyan
Write-Host '============================================' -ForegroundColor Cyan
Write-Host 'Local site: http://localhost:8765/' -ForegroundColor Green
if ($ip) { Write-Host "iPad on same Wi-Fi: http://${ip}:8765/" -ForegroundColor Cyan }
Write-Host 'Server listens on the local network. Allow private-network access in Windows Firewall if prompted.'
Write-Host 'Keep this window open. Press Ctrl+C to stop.'

$mime = @{
  '.html'='text/html; charset=utf-8'; '.js'='text/javascript; charset=utf-8';
  '.css'='text/css; charset=utf-8'; '.json'='application/json; charset=utf-8';
  '.png'='image/png'; '.jpg'='image/jpeg'; '.jpeg'='image/jpeg';
  '.glb'='model/gltf-binary'; '.wav'='audio/wav'; '.mp3'='audio/mpeg';
  '.svg'='image/svg+xml'; '.md'='text/markdown; charset=utf-8'; '.ico'='image/x-icon'
}

try {
  while ($listener.Server.IsBound) {
    $client = $null
    try {
      $client = $listener.AcceptTcpClient()
      $client.NoDelay = $true
      $stream = $client.GetStream()
      $reader = New-Object System.IO.StreamReader($stream, [Text.Encoding]::ASCII, $false, 1024, $true)
      $requestLine = $reader.ReadLine()
      if ([string]::IsNullOrWhiteSpace($requestLine)) { continue }
      $parts = $requestLine.Split(' ')
      if ($parts.Length -lt 2) { continue }
      while ($true) { $line = $reader.ReadLine(); if ($null -eq $line -or $line.Length -eq 0) { break } }
      $method = $parts[0].ToUpperInvariant()
      $status = '200 OK'
      $contentType = 'application/octet-stream'
      $bytes = [byte[]]@()
      if ($method -ne 'GET' -and $method -ne 'HEAD') {
        $status = '405 Method Not Allowed'
        $bytes = [Text.Encoding]::UTF8.GetBytes('405 Method Not Allowed')
        $contentType = 'text/plain; charset=utf-8'
      } else {
        try {
          $uri = [Uri]('http://localhost' + $parts[1])
          $relative = [Uri]::UnescapeDataString($uri.AbsolutePath.TrimStart('/')).Replace('/', [IO.Path]::DirectorySeparatorChar)
          if ([string]::IsNullOrWhiteSpace($relative)) { $relative = 'index.html' }
          $file = [IO.Path]::GetFullPath((Join-Path $root $relative))
          if (-not $file.StartsWith($rootPrefix, [StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path $file -PathType Leaf)) {
            $status = '404 Not Found'
            $bytes = [Text.Encoding]::UTF8.GetBytes('404 Not Found')
            $contentType = 'text/plain; charset=utf-8'
          } else {
            $bytes = [IO.File]::ReadAllBytes($file)
            $ext = [IO.Path]::GetExtension($file).ToLowerInvariant()
            if ($mime.ContainsKey($ext)) { $contentType = $mime[$ext] }
          }
        } catch {
          $status = '400 Bad Request'
          $bytes = [Text.Encoding]::UTF8.GetBytes('400 Bad Request')
          $contentType = 'text/plain; charset=utf-8'
        }
      }
      $header = "HTTP/1.1 $status`r`nContent-Type: $contentType`r`nContent-Length: $($bytes.Length)`r`nCache-Control: no-cache`r`nConnection: close`r`n`r`n"
      $headerBytes = [Text.Encoding]::ASCII.GetBytes($header)
      $stream.Write($headerBytes, 0, $headerBytes.Length)
      if ($method -ne 'HEAD' -and $bytes.Length -gt 0) { $stream.Write($bytes, 0, $bytes.Length) }
      $stream.Flush()
    } catch {
      # A browser may close a connection while navigating; continue serving other requests.
    } finally {
      if ($client) { $client.Close() }
    }
  }
} finally {
  $listener.Stop()
}
