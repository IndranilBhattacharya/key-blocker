import assert from "node:assert/strict";
import { setImmediate } from "node:timers/promises";
import { test } from "node:test";

function event() {
  const listeners = [];
  return {
    addListener: (listener) => { listeners.push(listener); },
    emit: (...args) => listeners.forEach((listener) => listener(...args)),
  };
}

async function until(condition) {
  for (let attempt = 0; attempt < 50; attempt++) {
    if (condition()) return;
    await setImmediate();
  }
  assert.fail("Expected the service worker operation to complete");
}

test("persists the right block reason before redirecting and ignores superseded navigations", async () => {
  const navigated = event();
  const removed = event();
  const session = new Map();
  const tabs = new Map();
  const blocked = new Map();
  let storageReads = 0;
  let allowWrite;
  let delayedWriteStarted = false;
  const delayedWrite = new Promise((resolve) => { allowWrite = resolve; });
  const origin = "chrome-extension://test-extension/";

  globalThis.chrome = {
    runtime: {
      getURL: (path) => origin + path,
      setUninstallURL: async () => {},
      onMessage: event(),
    },
    storage: {
      onChanged: event(),
      sync: { get: async () => { storageReads++; return { blockedWords: ["first", "second"] }; } },
      session: {
        set: async (values) => {
          for (const [key, value] of Object.entries(values)) {
            if (key === "blockedTab:3" && value.matches[0].value === "first") {
              delayedWriteStarted = true;
              await delayedWrite;
            }
            session.set(key, value);
          }
        },
        remove: async (key) => session.delete(key),
      },
    },
    tabs: {
      onUpdated: navigated,
      onRemoved: removed,
      get: async (id) => ({ url: tabs.get(id) }),
      update: async (id, { url }) => {
        const match = session.get(`blockedTab:${id}`);
        assert.equal(url, `${origin}key-blocked.html#${match.token}`);
        blocked.set(id, match.matches);
      },
    },
  };

  function navigate(id, path) {
    const url = `https://example.com/${path}`;
    tabs.set(id, url);
    navigated.emit(id, { url });
  }

  try {
    await import("../scripts/background.js");
    navigate(1, "first");
    navigate(2, "second");
    navigate(3, "first");
    await until(() => delayedWriteStarted && blocked.size === 2);

    navigate(3, "second");
    allowWrite();
    await until(() => blocked.size === 3);
    assert.deepEqual([...blocked.values()].map(([rule]) => rule.value), ["first", "second", "second"]);
    assert.equal(storageReads, 1);

    removed.emit(2);
    await until(() => !session.has("blockedTab:2"));
    assert.ok(session.has("blockedTab:1"));
  } finally {
    allowWrite();
    delete globalThis.chrome;
  }
});
