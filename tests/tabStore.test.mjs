import test from "node:test";
import assert from "node:assert/strict";

import {
  addCollection,
  exportCollections,
  getDomainSummary,
  importCollections,
  normalizeTabs,
  renameCollection,
  searchCollections,
  sortCollections
} from "../src/tabStore.js";

const now = "2026-06-19T00:20:00.000Z";

test("normalizeTabs keeps normal web tabs and removes browser internal pages", () => {
  const tabs = normalizeTabs([
    { title: "GitHub", url: "https://github.com/openai/codex", favIconUrl: "https://github.com/favicon.ico" },
    { title: "Edge Settings", url: "edge://settings" },
    { title: "Extensions", url: "chrome-extension://abc/options.html" },
    { title: "Local app", url: "http://localhost:5173/app" },
    { title: "No url" }
  ]);

  assert.deepEqual(tabs, [
    { title: "GitHub", url: "https://github.com/openai/codex", favIconUrl: "https://github.com/favicon.ico" },
    { title: "Local app", url: "http://localhost:5173/app", favIconUrl: "" }
  ]);
});

test("addCollection creates a named collection with sanitized tabs", () => {
  const collections = addCollection({
    existing: [],
    name: "  代码学习资料  ",
    tabs: [
      { title: "Hadoop", url: "https://hadoop.apache.org/" },
      { title: "Settings", url: "edge://settings" }
    ],
    now
  });

  assert.equal(collections.length, 1);
  assert.equal(collections[0].name, "代码学习资料");
  assert.equal(collections[0].tabs.length, 1);
  assert.equal(collections[0].createdAt, now);
  assert.match(collections[0].id, /^tabset-/);
});

test("sortCollections returns newest collections first", () => {
  const sorted = sortCollections([
    { id: "old", createdAt: "2026-06-17T00:00:00.000Z" },
    { id: "new", createdAt: "2026-06-19T00:00:00.000Z" },
    { id: "middle", createdAt: "2026-06-18T00:00:00.000Z" }
  ]);

  assert.deepEqual(sorted.map((item) => item.id), ["new", "middle", "old"]);
});

test("searchCollections matches collection names, tab titles, and tab urls", () => {
  const collections = [
    {
      id: "1",
      name: "代码学习资料",
      tabs: [{ title: "Hadoop Docs", url: "https://hadoop.apache.org/" }]
    },
    {
      id: "2",
      name: "Obsidian 美化",
      tabs: [{ title: "Theme Gallery", url: "https://forum.obsidian.md/" }]
    }
  ];

  assert.deepEqual(searchCollections(collections, "hadoop").map((item) => item.id), ["1"]);
  assert.deepEqual(searchCollections(collections, "美化").map((item) => item.id), ["2"]);
  assert.deepEqual(searchCollections(collections, "forum.obsidian").map((item) => item.id), ["2"]);
  assert.deepEqual(searchCollections(collections, "").map((item) => item.id), ["1", "2"]);
});

test("renameCollection trims names and keeps other collections untouched", () => {
  const collections = renameCollection(
    [
      { id: "1", name: "Old", tabs: [] },
      { id: "2", name: "Other", tabs: [] }
    ],
    "1",
    "  New Name  "
  );

  assert.equal(collections[0].name, "New Name");
  assert.equal(collections[1].name, "Other");
});

test("getDomainSummary returns unique domains with overflow count", () => {
  const summary = getDomainSummary(
    [
      { url: "https://github.com/a" },
      { url: "https://github.com/b" },
      { url: "https://developer.chrome.com/docs/extensions/" },
      { url: "http://localhost:5173" },
      { url: "https://hadoop.apache.org/" }
    ],
    3
  );

  assert.deepEqual(summary, ["github.com", "developer.chrome.com", "localhost", "+1"]);
});

test("exportCollections and importCollections round trip valid data", () => {
  const original = [
    {
      id: "1",
      name: "代码学习资料",
      createdAt: now,
      updatedAt: now,
      tabs: [{ title: "Hadoop", url: "https://hadoop.apache.org/", favIconUrl: "" }]
    }
  ];

  const json = exportCollections(original);
  assert.deepEqual(importCollections(json), original);
});

test("importCollections rejects invalid JSON shape", () => {
  assert.throws(() => importCollections("{\"bad\":true}"), /Invalid Edge Tab Keeper export/);
  assert.throws(() => importCollections("[{\"id\":\"1\",\"tabs\":[]}]"), /Invalid Edge Tab Keeper export/);
});
