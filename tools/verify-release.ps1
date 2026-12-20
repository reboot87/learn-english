$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$required = @(
  'index.html','Start.bat','README.md',
  'assets/animation_benny_manifest.json',
  'assets/models/benny_rigged.glb','assets/models/rabbit.glb','assets/models/duck.glb','assets/models/bird.glb',
  'assets/characters/benny/benny_front.png','assets/backgrounds/animal_forest_background.png'
)
foreach ($item in $required) { if (!(Test-Path (Join-Path $root $item) -PathType Leaf)) { throw "Missing: $item" } }
$html = Get-Content (Join-Path $root 'index.html') -Raw
foreach ($token in @('skinMatrices','inverseBindMatrices','JOINTS_0','WEIGHTS_0','playAnimation','mountCharacterCanvas','data-clip')) {
  if (!$html.Contains($token)) { throw "Missing 3D runtime hook: $token" }
}
if ($html -match '<script[^>]+src=["'']https?://') { throw 'External JavaScript CDN reference found.' }
$glbPath = Join-Path $root 'assets/models/benny_rigged.glb'
$bytes = [IO.File]::ReadAllBytes($glbPath)
if ($bytes.Length -lt 20 -or [Text.Encoding]::ASCII.GetString($bytes,0,4) -ne 'glTF') { throw 'Invalid Benny GLB header.' }
if ([BitConverter]::ToUInt32($bytes,4) -ne 2 -or [BitConverter]::ToUInt32($bytes,8) -ne $bytes.Length) { throw 'Invalid GLB version or length.' }
$jsonLength = [BitConverter]::ToUInt32($bytes,12)
if ([Text.Encoding]::ASCII.GetString($bytes,16,4) -ne 'JSON' -or (20 + $jsonLength) -gt $bytes.Length) { throw 'Invalid GLB JSON chunk.' }
$gltf = [Text.Encoding]::UTF8.GetString($bytes,20,[int]$jsonLength).Trim() | ConvertFrom-Json
if ($gltf.skins.Count -lt 1 -or $gltf.skins[0].joints.Count -ne 18) { throw 'Benny skin must contain 18 joints.' }
$attrs = $gltf.meshes[0].primitives[0].attributes
foreach ($attr in @('POSITION','NORMAL','JOINTS_0','WEIGHTS_0','COLOR_0')) { if ($null -eq $attrs.$attr) { throw "Missing GLB vertex attribute: $attr" } }
$clips = @($gltf.animations | ForEach-Object { $_.name })
foreach ($clip in @('Idle','Wave','Point','Jump','Clap','Talk')) { if ($clips -notcontains $clip) { throw "Missing animation clip: $clip" } }
Write-Host 'Little English v1.6 release checks passed.' -ForegroundColor Green
Write-Host 'Validated 18-joint skinned GLB, six animation clips, runtime hooks, and packaged local assets.'
