# Copy this file to config-azure-speech.ps1 and fill in your own values.
# Do not commit or share the real key. The key is read by the local server only.
$env:AZURE_SPEECH_KEY = 'YOUR_AZURE_SPEECH_RESOURCE_KEY'
$env:AZURE_SPEECH_REGION = 'YOUR_RESOURCE_REGION' # e.g. eastus
Write-Host 'Azure Speech environment configured for this PowerShell session.' -ForegroundColor Green
