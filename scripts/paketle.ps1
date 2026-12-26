# Dağıtılacak dosyaları üretir: dist\GUNDEM-Kurulum.exe ve aynı dosyanın zip'i. Önkoşullar: docs/DEVELOPMENT.md
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$package = "$root\dist\paket"

function Invoke-Checked([scriptblock]$Command) {
    & $Command
    if ($LASTEXITCODE -ne 0) { throw "Komut başarısız: $Command" }
}

# crt-static: karşı bilgisayarda Visual C++ paketi gerekmez.
# remap: derleyen kişinin klasör adları exe'nin içine yazılmaz.
$cargoHome = if ($env:CARGO_HOME) { $env:CARGO_HOME } else { "$env:USERPROFILE\.cargo" }
$env:CARGO_ENCODED_RUSTFLAGS = @(
    '-Ctarget-feature=+crt-static'
    "--remap-path-prefix=$cargoHome=cargo"
    "--remap-path-prefix=$root=gundem"
) -join [char]0x1f

Push-Location "$root\frontend"
try { Invoke-Checked { npm run build } } finally { Pop-Location }
Invoke-Checked { cargo build --release --locked --manifest-path "$root\backend\Cargo.toml" --target-dir "$root\backend\target\paket" }
Invoke-Checked { cargo build --release --locked --manifest-path "$root\launcher\Cargo.toml" --target-dir "$root\launcher\target\paket" --bin GUNDEM }

if (Test-Path $package) { Remove-Item $package -Recurse -Force -Confirm:$false }
New-Item -ItemType Directory -Force "$package\scripts" | Out-Null
Copy-Item "$root\backend\target\paket\release\gundem-backend.exe", "$root\launcher\target\paket\release\GUNDEM.exe" $package
Copy-Item "$root\*.cmd", "$root\launcher\*.cmd", "$root\backend\.env.example" $package
Copy-Item "$root\scripts\gundem.ps1" "$package\scripts"
Copy-Item "$root\frontend\dist" "$package\web" -Recurse

$env:GUNDEM_PAKET = $package
Invoke-Checked { cargo build --release --locked --manifest-path "$root\launcher\Cargo.toml" --target-dir "$root\launcher\target\paket" --features kurulum --bin GUNDEM-Kurulum }
Copy-Item "$root\launcher\target\paket\release\GUNDEM-Kurulum.exe" "$root\dist"
Compress-Archive "$root\dist\GUNDEM-Kurulum.exe" "$root\dist\GUNDEM-Kurulum.zip" -Force
Get-Item "$root\dist\GUNDEM-Kurulum.*" | Select-Object Name, Length
