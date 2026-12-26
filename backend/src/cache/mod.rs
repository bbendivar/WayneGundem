//! RAM tabanlı TTL cache.
//!
//! - Anahtar başına tek bir async kilit vardır; aynı anda gelen aynı istekler dışarıya bir kez gider.
//! - Yenileme başarısızsa eski veri `stale` işaretiyle döner.
//! - Başarısız denemeden sonra kısa süre yeni istek atılmaz.

use std::{
    collections::HashMap,
    future::Future,
    sync::{Arc, Mutex as StdMutex},
    time::{Duration, Instant},
};

use chrono::{DateTime, Utc};
use tokio::sync::Mutex;

use crate::errors::ProviderError;

pub const FAILURE_COOLDOWN: Duration = Duration::from_secs(30);

struct Entry<T> {
    value: Arc<T>,
    stored: Instant,
    fetched_at: DateTime<Utc>,
}

struct Slot<T> {
    entry: Option<Entry<T>>,
    failure: Option<(ProviderError, Instant)>,
}

struct Handle<T> {
    slot: Arc<Mutex<Slot<T>>>,
    last_used: Instant,
}

pub struct Loaded<T> {
    pub value: Option<Arc<T>>,
    pub fetched_at: Option<DateTime<Utc>>,
    /// Son yenileme denemesinin hatası; `value` doluysa veri eskidir.
    pub error: Option<ProviderError>,
}

pub struct TtlCache<T> {
    slots: StdMutex<HashMap<String, Handle<T>>>,
    capacity: usize,
}

impl<T> TtlCache<T> {
    pub fn new(capacity: usize) -> Self {
        Self {
            slots: StdMutex::new(HashMap::new()),
            capacity,
        }
    }

    fn slot(&self, key: &str) -> Arc<Mutex<Slot<T>>> {
        let mut slots = self.slots.lock().expect("cache kilidi");
        if !slots.contains_key(key) && slots.len() >= self.capacity {
            // Kullanımdaki kaydı silmek tek istek garantisini bozar; yalnızca boştakiler silinir.
            let oldest = slots
                .iter()
                .filter(|(_, h)| Arc::strong_count(&h.slot) == 1)
                .min_by_key(|(_, h)| h.last_used)
                .map(|(k, _)| k.clone());
            if let Some(oldest) = oldest {
                slots.remove(&oldest);
            }
        }
        let handle = slots.entry(key.to_owned()).or_insert_with(|| Handle {
            slot: Arc::new(Mutex::new(Slot {
                entry: None,
                failure: None,
            })),
            last_used: Instant::now(),
        });
        handle.last_used = Instant::now();
        handle.slot.clone()
    }

    pub async fn get_or_fetch<F, Fut>(&self, key: &str, ttl: Duration, fetch: F) -> Loaded<T>
    where
        F: FnOnce() -> Fut,
        Fut: Future<Output = Result<T, ProviderError>>,
    {
        let slot = self.slot(key);
        let mut slot = slot.lock().await;

        if let Some(entry) = &slot.entry
            && entry.stored.elapsed() < ttl
        {
            return loaded(Some(entry), None);
        }
        if let Some((error, until)) = &slot.failure
            && Instant::now() < *until
        {
            return loaded(slot.entry.as_ref(), Some(error.clone()));
        }

        match fetch().await {
            Ok(value) => {
                slot.failure = None;
                slot.entry = Some(Entry {
                    value: Arc::new(value),
                    stored: Instant::now(),
                    fetched_at: Utc::now(),
                });
                loaded(slot.entry.as_ref(), None)
            }
            Err(error) => {
                let wait = match &error {
                    ProviderError::RateLimited(wait) => (*wait).max(FAILURE_COOLDOWN),
                    _ => FAILURE_COOLDOWN,
                };
                slot.failure = Some((error.clone(), Instant::now() + wait));
                loaded(slot.entry.as_ref(), Some(error))
            }
        }
    }
}

fn loaded<T>(entry: Option<&Entry<T>>, error: Option<ProviderError>) -> Loaded<T> {
    Loaded {
        value: entry.map(|e| e.value.clone()),
        fetched_at: entry.map(|e| e.fetched_at),
        error,
    }
}

#[cfg(test)]
mod tests {
    use std::sync::atomic::{AtomicUsize, Ordering};

    use super::*;

    const LONG: Duration = Duration::from_secs(60);

    #[tokio::test]
    async fn concurrent_requests_fetch_once() {
        let cache = Arc::new(TtlCache::new(8));
        let calls = Arc::new(AtomicUsize::new(0));
        let tasks = (0..50).map(|_| {
            let (cache, calls) = (cache.clone(), calls.clone());
            tokio::spawn(async move {
                cache
                    .get_or_fetch("k", LONG, || async {
                        calls.fetch_add(1, Ordering::SeqCst);
                        tokio::time::sleep(Duration::from_millis(30)).await;
                        Ok(7)
                    })
                    .await
                    .value
            })
        });
        for result in futures::future::join_all(tasks).await {
            assert_eq!(*result.unwrap().unwrap(), 7);
        }
        assert_eq!(calls.load(Ordering::SeqCst), 1);
    }

    #[tokio::test]
    async fn refetches_after_ttl() {
        let cache = TtlCache::new(8);
        let ttl = Duration::from_millis(10);
        cache.get_or_fetch("k", ttl, || async { Ok(1) }).await;
        tokio::time::sleep(Duration::from_millis(25)).await;
        let second = cache.get_or_fetch("k", ttl, || async { Ok(2) }).await;
        assert_eq!(*second.value.unwrap(), 2);
    }

    #[tokio::test]
    async fn serves_stale_value_on_error_and_cools_down() {
        let cache = TtlCache::new(8);
        let ttl = Duration::ZERO;
        cache.get_or_fetch("k", ttl, || async { Ok(1) }).await;
        let failed = cache
            .get_or_fetch("k", ttl, || async { Err(ProviderError::Timeout) })
            .await;
        assert_eq!(*failed.value.unwrap(), 1);
        assert_eq!(failed.error, Some(ProviderError::Timeout));
        let cooled = cache
            .get_or_fetch("k", ttl, || async {
                panic!("bekleme süresinde istek atıldı")
            })
            .await;
        assert_eq!(cooled.error, Some(ProviderError::Timeout));
    }

    #[tokio::test]
    async fn capacity_is_bounded() {
        let cache = TtlCache::new(3);
        for i in 0..20 {
            cache
                .get_or_fetch(&i.to_string(), LONG, || async { Ok(i) })
                .await;
        }
        assert_eq!(cache.slots.lock().unwrap().len(), 3);
    }
}
