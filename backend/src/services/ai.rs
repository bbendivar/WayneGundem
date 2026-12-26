use std::sync::Arc;

use futures::future::join_all;
use serde::Serialize;

use super::{App, merge_statuses, news::Hidden, ttl};
use crate::{
    models::{AiModel, Category, Leaderboard, NewsItem, OpenModel, SourceStatus, Topic},
    providers::{
        ARENA, HUGGINGFACE, OPENROUTER,
        ai::{arena, huggingface, openrouter},
    },
};

const MAX_NEWS: usize = 12;

#[derive(Debug, Serialize)]
pub struct AiOverview {
    pub leaderboards: Vec<Leaderboard>,
    pub new_models: Vec<AiModel>,
    pub open_models: Vec<OpenModel>,
    pub news: Vec<NewsItem>,
}

impl App {
    pub async fn ai(&self, hidden: &Hidden) -> (AiOverview, Vec<SourceStatus>) {
        let (http, urls) = (&self.http, &self.endpoints);
        let boards = join_all(arena::BOARDS.map(|(id, label)| async move {
            let mut board = self
                .load(ARENA, ARENA.id, &self.leaderboards, id, ttl::AI, || {
                    arena::leaderboard(http, &urls.arena, id, label)
                })
                .await;
            if let Some(message) = &mut board.status.message {
                *message = format!("{label}: {message}");
            }
            board
        }));
        let (boards, new_models, open_models, (news, news_status)) = tokio::join!(
            boards,
            self.load(
                OPENROUTER,
                OPENROUTER.id,
                &self.ai_models,
                "models",
                ttl::AI,
                || { openrouter::models(http, &urls.openrouter) }
            ),
            self.load(
                HUGGINGFACE,
                HUGGINGFACE.id,
                &self.open_models,
                "trending",
                ttl::AI,
                || { huggingface::trending(http, &urls.huggingface) }
            ),
            self.news(Some(Category::Technology), hidden),
        );
        let mut statuses = Vec::new();
        let mut leaderboards = Vec::new();
        for board in boards {
            statuses.push(board.status);
            leaderboards.extend(board.value.map(Arc::unwrap_or_clone));
        }
        statuses.extend([new_models.status, open_models.status]);
        statuses.extend(news_status);
        let overview = AiOverview {
            leaderboards,
            new_models: new_models
                .value
                .map(Arc::unwrap_or_clone)
                .unwrap_or_default(),
            open_models: open_models
                .value
                .map(Arc::unwrap_or_clone)
                .unwrap_or_default(),
            news: news
                .into_iter()
                .filter(|n| n.topics.contains(&Topic::Ai))
                .take(MAX_NEWS)
                .collect(),
        };
        (overview, merge_statuses(statuses))
    }
}
