use std::net::{SocketAddr, UdpSocket};

/// Aynı ağdaki telefonun açacağı adres. Sunucu yalnızca bu bilgisayarı dinliyorsa `None`.
pub fn lan_url(addr: SocketAddr) -> Option<String> {
    if addr.ip().is_loopback() {
        return None;
    }
    let ip = if addr.ip().is_unspecified() {
        // UDP `connect` paket göndermez; işletim sistemi yalnızca çıkış arayüzünü seçer.
        let socket = UdpSocket::bind("0.0.0.0:0").ok()?;
        socket.connect("192.0.2.1:9").ok()?;
        socket.local_addr().ok()?.ip()
    } else {
        addr.ip()
    };
    Some(format!("http://{}", SocketAddr::new(ip, addr.port())))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn loopback_is_not_reachable_from_the_phone() {
        assert_eq!(lan_url("127.0.0.1:5173".parse().unwrap()), None);
        assert_eq!(
            lan_url("192.168.1.5:80".parse().unwrap()).as_deref(),
            Some("http://192.168.1.5:80")
        );
    }
}
