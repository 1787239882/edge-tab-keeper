export const STORAGE_KEY = "tabKeeperCollections";

const SAVEABLE_PROTOCOLS = new Set(["http:", "https:", "file:"]);

export function normalizeTabs(tabs) {
  if (!Array.isArray(tabs)) {
    return [];
  }

  return tabs
    .filter((tab) => typeof tab?.url === "string")
    .filter((tab) => {
      try {
        return SAVEABLE_PROTOCOLS.has(new URL(tab.url).protocol);
      } catch {
        return false;
      }
    })
    .map((tab) => ({
      title: String(tab.title || tab.url).trim(),
      url: tab.url,
      favIconUrl: typeof tab.favIconUrl === "string" ? tab.favIconUrl : ""
    }));
}

export function addCollection({ existing, name, tabs, now = new Date().toISOString() }) {
  const normalizedTabs = normalizeTabs(tabs);
  if (normalizedTabs.length === 0) {
    throw new Error("No saveable tabs found");
  }

  const cleanName = sanitizeName(name) || defaultCollectionName(now);
  const collection = {
    id: createId(now),
    name: cleanName,
    createdAt: now,
    updatedAt: now,
    tabs: normalizedTabs
  };

  return sortCollections([collection, ...safeArray(existing)]);
}

export function sortCollections(collections) {
  return [...safeArray(collections)].sort((a, b) => {
    const bTime = Date.parse(b.createdAt || b.updatedAt || 0);
    const aTime = Date.parse(a.createdAt || a.updatedAt || 0);
    return bTime - aTime;
  });
}

export function searchCollections(collections, query) {
  const term = String(query || "").trim().toLowerCase();
  const sorted = sortCollections(collections);

  if (!term) {
    return sorted;
  }

  return sorted.filter((collection) => {
    const haystack = [
      collection.name,
      ...safeArray(collection.tabs).flatMap((tab) => [tab.title, tab.url])
    ]
      .join(" ")
      .toLowerCase();

    return haystack.includes(term);
  });
}

export function renameCollection(collections, id, name, now = new Date().toISOString()) {
  const cleanName = sanitizeName(name);
  if (!cleanName) {
    throw new Error("Collection name cannot be empty");
  }

  return safeArray(collections).map((collection) =>
    collection.id === id ? { ...collection, name: cleanName, updatedAt: now } : collection
  );
}

export function deleteCollection(collections, id) {
  return safeArray(collections).filter((collection) => collection.id !== id);
}

export function getDomainSummary(tabs, limit = 3) {
  const domains = [];

  for (const tab of safeArray(tabs)) {
    try {
      const host = new URL(tab.url).hostname;
      if (host && !domains.includes(host)) {
        domains.push(host);
      }
    } catch {
      // Ignore malformed URLs in display summaries.
    }
  }

  const visible = domains.slice(0, limit);
  const overflow = domains.length - visible.length;
  return overflow > 0 ? [...visible, `+${overflow}`] : visible;
}

export function exportCollections(collections) {
  return JSON.stringify(sortCollections(collections), null, 2);
}

export function importCollections(json) {
  let parsed;
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new Error("Invalid Edge Tab Keeper export: JSON parse failed");
  }

  if (!Array.isArray(parsed) || !parsed.every(isValidCollection)) {
    throw new Error("Invalid Edge Tab Keeper export");
  }

  return sortCollections(parsed);
}

export function formatDateTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat("zh-CN", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(date);
}

export function defaultCollectionName(value = new Date().toISOString()) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "未命名标签组";
  }

  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  }).format(date);
}

function sanitizeName(name) {
  return String(name || "").trim().replace(/\s+/g, " ");
}

function createId(now) {
  const random = Math.random().toString(36).slice(2, 9);
  return `tabset-${Date.parse(now) || Date.now()}-${random}`;
}

function isValidCollection(collection) {
  return (
    typeof collection?.id === "string" &&
    typeof collection.name === "string" &&
    typeof collection.createdAt === "string" &&
    Array.isArray(collection.tabs) &&
    collection.tabs.every((tab) => typeof tab?.title === "string" && typeof tab.url === "string")
  );
}

function safeArray(value) {
  return Array.isArray(value) ? value : [];
}
