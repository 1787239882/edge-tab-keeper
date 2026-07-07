import test from "node:test";
import assert from "node:assert/strict";

import { restoreCollection } from "../src/chromeAdapter.js";

test("restoreCollection opens all collection tabs in a new window by default", async () => {
  const created = [];
  globalThis.chrome = {
    windows: {
      create: async (payload) => created.push(payload)
    },
    tabs: {
      create: async () => {
        throw new Error("tabs.create should not be called");
      }
    }
  };

  await restoreCollection({
    tabs: [
      { url: "https://example.com/a" },
      { url: "https://example.com/b" }
    ]
  });

  assert.deepEqual(created, [
    {
      url: ["https://example.com/a", "https://example.com/b"],
      focused: true
    }
  ]);
});

test("restoreCollection can append tabs to the current window", async () => {
  const created = [];
  globalThis.chrome = {
    windows: {
      create: async () => {
        throw new Error("windows.create should not be called");
      }
    },
    tabs: {
      create: async (payload) => created.push(payload)
    }
  };

  await restoreCollection(
    {
      tabs: [
        { url: "https://example.com/a" },
        { url: "https://example.com/b" }
      ]
    },
    "current-window"
  );

  assert.deepEqual(created, [
    { url: "https://example.com/a", active: false },
    { url: "https://example.com/b", active: false }
  ]);
});
