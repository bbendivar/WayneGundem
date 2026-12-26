# GÜNDEM'i açar, kapatır ve Windows ayarlarını yapar. Kullanımı: docs/DEVELOPMENT.md
param(
    [ValidateSet('open', 'start', 'stop', 'shortcut', 'autostart', 'phone', 'phone-on', 'phone-off', 'uninstall')]
    [string]$Action = 'open'
)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$launcher = "$root\GUNDEM.exe"
# Kurulum dosyasıyla gelen düzende sunucu ve arayüz doğrudan bu klasördedir.
$installed = Test-Path "$root\gundem-backend.exe"
if ($installed) {
    $exe = "$root\gundem-backend.exe"; $dist = "$root\web"; $work = $root
} else {
    $exe = "$root\backend\target\release\gundem-backend.exe"; $dist = "$root\frontend\dist"; $work = "$root\backend"
}
$log = "$work\gundem.log"
$errorLog = "$work\gundem-hata.log"
$port = 5173
# Tercihler tarayıcıda adrese bağlı saklanır; bu adres değişirse ayarlar görünmez.
$url = "http://127.0.0.1:$port"
$ruleName = 'GUNDEM-telefon'
$startupLink = "$([Environment]::GetFolderPath('Startup'))\GUNDEM.lnk"

function Show-Message([string]$Text, [string]$Buttons = 'OK', [string]$Icon = 'Information') {
    Add-Type -AssemblyName System.Windows.Forms
    [System.Windows.Forms.MessageBox]::Show($Text, 'GÜNDEM', $Buttons, $Icon)
}

function Test-Running {
    try {
        $health = Invoke-RestMethod "$url/api/v1/health" -TimeoutSec 2
        return $health.data.status -eq 'ok'
    } catch { return $false }
}

function Get-Server { Get-Process gundem-backend -ErrorAction SilentlyContinue | Where-Object Path -eq $exe }

function Test-PhoneAccess {
    # Kural yalnızca "Özel" ağlar içindir; kafe gibi "Genel" ağlarda uygulama dışarıya hiç açılmaz.
    $rule = Get-NetFirewallRule -Name $ruleName -ErrorAction SilentlyContinue
    $private = Get-NetConnectionProfile -ErrorAction SilentlyContinue | Where-Object NetworkCategory -eq 'Private'
    return [bool]($rule -and $private)
}

function Start-Server {
    if (Test-Running) { return }
    if (-not (Test-Path $exe) -or -not (Test-Path "$dist\index.html")) {
        if ($installed) { throw 'Bazı dosyalar eksik. GUNDEM-Kurulum.exe dosyasını yeniden çalıştırın.' }
        throw 'Uygulama derlenmemiş. docs\DEVELOPMENT.md içindeki derleme komutlarını çalıştırın.'
    }
    $env:GUNDEM_HOST = if (Test-PhoneAccess) { '0.0.0.0' } else { '127.0.0.1' }
    $env:GUNDEM_PORT = $port
    $env:GUNDEM_WEB_DIR = $dist
    $env:NO_COLOR = '1'
    $server = Start-Process $exe -WorkingDirectory $work -WindowStyle Hidden -PassThru `
        -RedirectStandardOutput $log -RedirectStandardError $errorLog
    for ($i = 0; $i -lt 40; $i++) {
        if (Test-Running) { return }
        if ($server.HasExited) { break }
        Start-Sleep -Milliseconds 250
    }
    throw "GÜNDEM başlatılamadı. $port numaralı bağlantı noktasını başka bir program kullanıyor olabilir. Ayrıntı: $errorLog"
}

function Stop-Server {
    Get-Server | ForEach-Object { Stop-Process -Id $_.Id -Confirm:$false; $_.WaitForExit(5000) | Out-Null }
}

function New-Link([string]$Path, [string]$Arguments) {
    $link = (New-Object -ComObject WScript.Shell).CreateShortcut($Path)
    if (Test-Path $launcher) {
        $link.TargetPath = $launcher
        $link.Arguments = $Arguments
        $link.IconLocation = "$launcher,0"
    } else {
        $link.TargetPath = "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe"
        $link.Arguments = "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$PSCommandPath`" $Arguments"
        $link.WindowStyle = 7
        $link.IconLocation = "$root\frontend\public\gundem.ico"
    }
    $link.WorkingDirectory = $root
    $link.Save()
}

function Remove-Link([string]$Path) {
    if (-not (Test-Path $Path)) { return }
    $target = (New-Object -ComObject WScript.Shell).CreateShortcut($Path).TargetPath
    if ($target -eq $launcher) { Remove-Item $Path -Confirm:$false }
}

try {
    switch ($Action) {
        'open' { Start-Server; Start-Process $url }
        'start' { Start-Server }
        'stop' { Stop-Server }
        'shortcut' { New-Link "$([Environment]::GetFolderPath('Desktop'))\GUNDEM.lnk" 'open' }
        'autostart' {
            if (Test-Path $startupLink) {
                Remove-Item $startupLink -Confirm:$false
                Show-Message 'GÜNDEM artık bilgisayar açılınca başlamayacak.' | Out-Null
            } else {
                New-Link $startupLink 'start'
                Show-Message 'GÜNDEM bilgisayar açılınca arka planda başlayacak. Kapatmak için bu dosyaya yeniden çift tıklayın.' | Out-Null
            }
        }
        'phone' {
            $isOn = [bool](Get-NetFirewallRule -Name $ruleName -ErrorAction SilentlyContinue)
            $question = if ($isOn) { 'Telefondan erişim açık. Kapatılsın mı?' } else {
                "Telefondan erişim açılsın mı?`n`n" +
                "• Bağlı olduğunuz ağ Windows'ta `"Özel ağ`" yapılır. Bunu yalnızca evdeki Wi-Fi'da yapın.`n" +
                "• Bu ağdaki cihazlar GÜNDEM'i parola olmadan açabilir. İnternetten erişilemez.`n`n" +
                'Windows sizden yönetici izni isteyecek.'
            }
            if ((Show-Message $question 'YesNo' 'Question') -ne 'Yes') { return }
            $next = if ($isOn) { 'phone-off' } else { 'phone-on' }
            # Yalnızca güvenlik duvarı adımı yönetici olarak çalışır; sunucu normal kullanıcıyla kalır.
            $step = Start-Process powershell.exe -Verb RunAs -Wait -PassThru -WindowStyle Hidden `
                -ArgumentList "-NoProfile -ExecutionPolicy Bypass -File `"$PSCommandPath`" $next"
            if ($step.ExitCode -ne 0) { return }
            Stop-Server
            Start-Server
            $phone = (Invoke-RestMethod "$url/api/v1/network").data.phone_url
            $result = if ($isOn) { 'Telefondan erişim kapatıldı.' }
            elseif ($phone) { "Telefonda bu adresi açın:`n`n$phone" }
            else { 'Kural eklendi ama ağ "Özel" görünmüyor. Windows ağ ayarlarından Wi-Fi ağınızı "Özel ağ" yapıp GÜNDEM''i yeniden açın.' }
            Show-Message $result | Out-Null
        }
        'phone-on' {
            Get-NetConnectionProfile | Where-Object { $_.IPv4Connectivity -eq 'Internet' -and $_.NetworkCategory -eq 'Public' } |
                Set-NetConnectionProfile -NetworkCategory Private
            Remove-NetFirewallRule -Name $ruleName -ErrorAction SilentlyContinue
            New-NetFirewallRule -Name $ruleName -DisplayName 'GÜNDEM (telefondan erişim)' -Direction Inbound -Action Allow `
                -Program $exe -Protocol TCP -LocalPort $port -RemoteAddress LocalSubnet -Profile Private | Out-Null
        }
        'phone-off' { Remove-NetFirewallRule -Name $ruleName }
        'uninstall' {
            # Yalnızca kurulum dosyasının oluşturduğu klasör silinir.
            if (-not $installed -or $root -ne "$env:LOCALAPPDATA\Programs\GUNDEM") { throw 'Bu kopya kurulum dosyasıyla kurulmamış; klasörü elle silebilirsiniz.' }
            if (Get-NetFirewallRule -Name $ruleName -ErrorAction SilentlyContinue) { throw 'Önce "Telefon erişimi" dosyasıyla telefondan erişimi kapatın, sonra yeniden deneyin.' }
            if ((Show-Message "GÜNDEM bu bilgisayardan kaldırılsın mı?`n`nSilinecek klasör: $root" 'YesNo' 'Question') -ne 'Yes') { return }
            Stop-Server
            Remove-Link "$([Environment]::GetFolderPath('Desktop'))\GUNDEM.lnk"
            Remove-Link $startupLink
            Set-Location $env:TEMP
            Get-ChildItem $root -Force | Remove-Item -Recurse -Force -Confirm:$false
            Show-Message 'GÜNDEM kaldırıldı. Ayarlarınız tarayıcınızda durur; silmek için tarayıcıdan 127.0.0.1 site verilerini temizleyin.' | Out-Null
        }
    }
} catch {
    Show-Message $_.Exception.Message 'OK' 'Error' | Out-Null
    exit 1
}
