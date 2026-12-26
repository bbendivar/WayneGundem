//! Çift tıklanan GUNDEM.exe: konsol penceresi göstermeden `scripts/gundem.ps1` dosyasını çalıştırır.
//! Bütün iş betiktedir; böylece simge, açılışta başlatma ve exe aynı yolu kullanır.
#![windows_subsystem = "windows"]

mod powershell;

use std::{env, process::ExitCode};

use powershell::{powershell, show_error};

fn main() -> ExitCode {
    let script = env::current_exe()
        .ok()
        .and_then(|exe| Some(exe.parent()?.join(r"scripts\gundem.ps1")))
        .filter(|path| path.is_file());
    let Some(script) = script else {
        show_error(
            "GUNDEM.exe kendi klasöründe durmalı. Başka yerden açmak için masaüstü kısayolunu kullanın.",
        );
        return ExitCode::FAILURE;
    };
    let action = env::args().nth(1).unwrap_or_else(|| "open".into());
    match powershell().arg("-File").arg(script).arg(action).status() {
        Ok(status) if status.success() => ExitCode::SUCCESS,
        _ => ExitCode::FAILURE,
    }
}
