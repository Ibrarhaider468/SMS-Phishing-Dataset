# API aur frontend ek saath. Ctrl+C dono band karta hai.
$ErrorActionPreference = "Stop"
$root = $PSScriptRoot

# alag process, taake setup_check ka exit is script ko na kaat de
& powershell.exe -NoProfile -File (Join-Path $root "setup_check.ps1")
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

function Test-Port([int]$port) {
    $client = New-Object System.Net.Sockets.TcpClient
    try {
        $client.Connect("127.0.0.1", $port)
        return $true
    } catch {
        return $false
    } finally {
        $client.Dispose()
    }
}

if (Test-Port 8000) {
    Write-Host "Port 8000 pehle se use ho raha hai. Purana API band karo, phir dubara chalao."
    exit 1
}
if (Test-Port 5173) {
    Write-Host "Port 5173 pehle se use ho raha hai. Purana frontend band karo, phir dubara chalao."
    exit 1
}

$api = Start-Process -FilePath (Join-Path $root "venv\Scripts\python.exe") `
    -ArgumentList "-m", "uvicorn", "api.main:app", "--host", "127.0.0.1", "--port", "8000" `
    -WorkingDirectory $root -PassThru
$npm = (Get-Command npm.cmd -ErrorAction SilentlyContinue).Source
if (-not $npm) { $npm = (Get-Command npm).Source }
$frontend = Start-Process -FilePath $npm `
    -ArgumentList "run", "dev", "--", "--host", "127.0.0.1", "--port", "5173", "--strictPort" `
    -WorkingDirectory (Join-Path $root "frontend") -PassThru

Write-Host "API:      http://127.0.0.1:8000/docs"
Write-Host "Frontend: http://127.0.0.1:5173"
Write-Host "Ctrl+C dono processes band karega."

try {
    while (-not $api.HasExited -and -not $frontend.HasExited) {
        Start-Sleep -Milliseconds 400
    }
} finally {
    foreach ($proc in @($api, $frontend)) {
        if ($null -ne $proc -and -not $proc.HasExited) {
            & taskkill.exe /PID $proc.Id /T /F | Out-Null
        }
    }
}
