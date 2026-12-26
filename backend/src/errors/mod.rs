use std::time::Duration;

use axum::{
    Json,
    http::StatusCode,
    response::{IntoResponse, Response},
};

use crate::models::{Envelope, ErrorBody, Meta, SourceStatus};

/// Tek bir harici kaynağın hatası. Mesajlar arayüzde gösterilir.
#[derive(Debug, Clone, PartialEq, thiserror::Error)]
pub enum ProviderError {
    #[error("Zaman aşımı")]
    Timeout,
    #[error("Bağlantı kurulamadı")]
    Connection,
    #[error("Kaynak HTTP {0} döndürdü")]
    Status(u16),
    #[error("Kaynağın istek limiti aşıldı")]
    RateLimited(Duration),
    #[error("Yanıt izin verilen boyutu aşıyor")]
    TooLarge,
    #[error("Bu adreste RSS akışı bulunamadı")]
    NoFeed,
    #[error("Yanıt çözümlenemedi: {0}")]
    Parse(String),
}

/// İstemciye dönen API hatası.
#[derive(Debug)]
pub enum ApiError {
    InvalidParameter(String),
    NotFound,
    /// İstek geçerli ama şu an yapılamaz (anahtar yok, günlük sınır doldu).
    Unavailable(String),
    Upstream(Vec<SourceStatus>),
}

impl IntoResponse for ApiError {
    fn into_response(self) -> Response {
        let (status, code, message, sources) = match self {
            Self::InvalidParameter(m) => (StatusCode::BAD_REQUEST, "invalid_parameter", m, vec![]),
            Self::NotFound => (
                StatusCode::NOT_FOUND,
                "not_found",
                "Böyle bir uç nokta yok".into(),
                vec![],
            ),
            Self::Unavailable(m) => (StatusCode::CONFLICT, "unavailable", m, vec![]),
            Self::Upstream(sources) => (
                StatusCode::BAD_GATEWAY,
                "upstream_unavailable",
                "Veri kaynaklarına şu anda ulaşılamıyor".into(),
                sources,
            ),
        };
        let body = Envelope::<()> {
            data: None,
            meta: Meta::new(sources),
            error: Some(ErrorBody { code, message }),
        };
        (status, Json(body)).into_response()
    }
}
