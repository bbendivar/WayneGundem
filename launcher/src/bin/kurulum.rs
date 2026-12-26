//! GUNDEM-Kurulum.exe: içindeki dosyaları kullanıcının kendi klasörüne açar, masaüstüne kısayol
//! koyar ve uygulamayı başlatır. Yönetici izni istemez. Yeniden çalıştırmak günceller.
#![windows_subsystem = "windows"]

#[path = "../powershell.rs"]
mod powershell;

use std::{
    env, fs, io,
    path::{Path, PathBuf},
    process::ExitCode,
};

use powershell::{powershell, show_error};

include!(concat!(env!("OUT_DIR"), "/paket.rs"));

fn run(root: &Path, action: &str) -> io::Result<bool> {
    let script = root.join(r"scripts\gundem.ps1");
    let status = powershell().arg("-File").arg(script).arg(action).status()?;
    Ok(status.success())
}

fn install(root: &Path) -> io::Result<()> {
    // Çalışan eski sürüm dosyalarını kilitler. Kullanıcının `.env` dosyasına dokunulmaz.
    if root.join(r"scripts\gundem.ps1").is_file() {
        run(root, "stop")?;
    }
    let web = root.join("web");
    if web.is_dir() {
        fs::remove_dir_all(web)?;
    }
    for (name, bytes) in FILES {
        let path = root.join(name);
        if let Some(folder) = path.parent() {
            fs::create_dir_all(folder)?;
        }
        fs::write(path, bytes)?;
    }
    Ok(())
}

fn main() -> ExitCode {
    let Some(local) = env::var_os("LOCALAPPDATA") else {
        show_error("Kullanıcı klasörü bulunamadı.");
        return ExitCode::FAILURE;
    };
    let root = PathBuf::from(local).join(r"Programs\GUNDEM");
    if let Err(error) = install(&root) {
        show_error(&format!(
            "Kurulum tamamlanamadı: {error}\n\nKlasör: {}",
            root.display()
        ));
        return ExitCode::FAILURE;
    }
    // Betik kendi hatasını pencereyle gösterir.
    match (run(&root, "shortcut"), run(&root, "open")) {
        (Ok(true), Ok(true)) => ExitCode::SUCCESS,
        _ => ExitCode::FAILURE,
    }
}
