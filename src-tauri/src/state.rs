use std::{
    collections::HashMap,
    sync::{atomic::AtomicBool, Arc},
};

use irmkclient::{BazaarClient, MyketClient};
use tokio::sync::{Mutex, RwLock};

pub(crate) const ANDROID_SDK_VERSION: u8 = 35;

#[derive(Clone)]
pub(crate) struct AppState {
    pub(crate) bazaar: BazaarClient,
    pub(crate) myket: Arc<RwLock<MyketState>>,
    pub(crate) http: reqwest::Client,
    pub(crate) downloads: Arc<Mutex<HashMap<String, Arc<AtomicBool>>>>,
}

#[derive(Debug)]
pub(crate) enum MyketState {
    Loading,
    Ready(MyketClient),
    Error,
}

impl AppState {
    pub(crate) fn new() -> Self {
        let state = Self {
            bazaar: BazaarClient::new(ANDROID_SDK_VERSION),
            myket: Arc::new(RwLock::new(MyketState::Loading)),
            http: reqwest::Client::new(),
            downloads: Arc::new(Mutex::new(HashMap::new())),
        };

        crate::market::spawn_myket_init(state.myket.clone(), true);

        state
    }
}
