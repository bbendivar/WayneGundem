use std::{env, fs, path::Path};

fn main() {
    println!("cargo:rerun-if-changed=../frontend/public/gundem.ico");
    winresource::WindowsResource::new()
        .set_icon("../frontend/public/gundem.ico")
        .set("FileDescription", "GÜNDEM")
        .set("ProductName", "GÜNDEM")
        .compile()
        .expect("simge eklenemedi");

    if env::var_os("CARGO_FEATURE_KURULUM").is_some() {
        embed_package();
    }
}

/// Paket klasöründeki her dosyayı `(göreli yol, içerik)` listesine çevirir.
fn embed_package() {
    println!("cargo:rerun-if-env-changed=GUNDEM_PAKET");
    let root = env::var("GUNDEM_PAKET").expect("GUNDEM_PAKET paket klasörünü göstermeli");
    let mut list = String::from("pub static FILES: &[(&str, &[u8])] = &[\n");
    walk(Path::new(&root), Path::new(&root), &mut list);
    list.push_str("];\n");
    let out = Path::new(&env::var_os("OUT_DIR").expect("OUT_DIR")).join("paket.rs");
    fs::write(out, list).expect("dosya listesi yazılamadı");
}

fn walk(root: &Path, folder: &Path, list: &mut String) {
    println!("cargo:rerun-if-changed={}", folder.display());
    for entry in fs::read_dir(folder).expect("paket klasörü okunamadı") {
        let path = entry.expect("paket dosyası okunamadı").path();
        if path.is_dir() {
            walk(root, &path, list);
        } else {
            println!("cargo:rerun-if-changed={}", path.display());
            let name = path.strip_prefix(root).expect("paket içi yol");
            list.push_str(&format!(
                "    ({:?}, include_bytes!({:?})),\n",
                name.display().to_string(),
                path.display().to_string()
            ));
        }
    }
}
