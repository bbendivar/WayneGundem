use std::{env, os::windows::process::CommandExt, path::PathBuf, process::Command};

const CREATE_NO_WINDOW: u32 = 0x0800_0000;

/// Konsol penceresi göstermeyen PowerShell.
pub fn powershell() -> Command {
    let system = env::var_os("SystemRoot").unwrap_or_else(|| r"C:\Windows".into());
    let mut command =
        Command::new(PathBuf::from(system).join(r"System32\WindowsPowerShell\v1.0\powershell.exe"));
    command
        .args(["-NoProfile", "-ExecutionPolicy", "Bypass"])
        .creation_flags(CREATE_NO_WINDOW);
    command
}

/// Hata penceresi. Metin komuta değil ortam değişkenine konur; içindeki tırnaklar çalıştırılmaz.
pub fn show_error(message: &str) {
    let _ = powershell()
        .env("GUNDEM_MESAJ", message)
        .args([
            "-Command",
            "Add-Type -AssemblyName System.Windows.Forms; \
             [System.Windows.Forms.MessageBox]::Show($env:GUNDEM_MESAJ, 'GÜNDEM', 'OK', 'Error')",
        ])
        .status();
}
