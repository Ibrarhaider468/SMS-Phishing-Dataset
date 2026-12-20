# Demo se pehle: python, node, venv, model, data
$root = $PSScriptRoot
$missing = @()

function Report([string]$name, [bool]$ok) {
    if ($ok) {
        Write-Host "OK       $name"
    } else {
        Write-Host "MISSING  $name"
        $script:missing += $name
    }
}

$python = Get-Command python -ErrorAction SilentlyContinue
$node = Get-Command node -ErrorAction SilentlyContinue
Report "python" ([bool]$python)
Report "node" ([bool]$node)
Report "venv (venv\Scripts\python.exe)" (Test-Path (Join-Path $root "venv\Scripts\python.exe"))
Report "model (reference_cursor\models\api_model.joblib)" (Test-Path (Join-Path $root "reference_cursor\models\api_model.joblib"))
Report "data (data\Dataset_5971.csv)" (Test-Path (Join-Path $root "data\Dataset_5971.csv"))

if ($missing.Count -gt 0) {
    Write-Host "Setup incomplete."
    exit 1
}
Write-Host "Setup OK."
exit 0
