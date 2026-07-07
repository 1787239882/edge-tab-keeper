import {
  addCollection,
  deleteCollection,
  importCollections,
  renameCollection,
  sortCollections,
  STORAGE_KEY
} from "./tabStore.js";

export async function getCollections() {
  const result = await chrome.storage.local.get(STORAGE_KEY);
  return sortCollections(result[STORAGE_KEY] || []);
}

export async function setCollections(collections) {
  const sorted = sortCollections(collections);
  await chrome.storage.local.set({ [STORAGE_KEY]: sorted });
  return sorted;
}

export async function captureCurrentWindow(name) {
  const tabs = await chrome.tabs.query({ currentWindow: true });
  const collections = await getCollections();
  const next = addCollection({ existing: collections, name, tabs });
  await setCollections(next);
  return next[0];
}

export async function restoreCollection(collection, mode = "new-window") {
  const urls = collection.tabs.map((tab) => tab.url);
  if (urls.length === 0) {
    return;
  }

  if (mode === "current-window") {
    await Promise.all(urls.map((url) => chrome.tabs.create({ url, active: false })));
    return;
  }

  await chrome.windows.create({ url: urls, focused: true });
}

export async function removeCollection(id) {
  const collections = await getCollections();
  return setCollections(deleteCollection(collections, id));
}

export async function updateCollectionName(id, name) {
  const collections = await getCollections();
  return setCollections(renameCollection(collections, id, name));
}

export async function importCollectionJson(json) {
  const imported = importCollections(json);
  return setCollections(imported);
}

export async function openManagementPage() {
  await chrome.runtime.openOptionsPage();
}
