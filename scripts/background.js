import { createRule, findMatches, readRules, sameRule } from "./rules.js";

const extensionUrl = chrome.runtime.getURL("");
const blockedUrl = chrome.runtime.getURL("key-blocked.html");
const blockedFragmentUrl = `${blockedUrl}#`;
const ruleKeys = ["blockedWords", "blockingRules"];
const navigations = new Map();
let ruleSnapshot;
let ruleWrites = Promise.resolve();

function getRules() {
  ruleSnapshot ??= chrome.storage.sync.get(ruleKeys).then(readRules).catch((error) => {
    ruleSnapshot = undefined;
    throw error;
  });
  return ruleSnapshot;
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "sync" && ruleKeys.some((key) => key in changes)) {
    ruleSnapshot = undefined;
  }
});

function matchKey(tabId) {
  return `blockedTab:${tabId}`;
}

function isLatest(tabId, navigation) {
  return navigations.get(tabId) === navigation && navigation.nextUrl === undefined;
}

async function checkNavigation(tabId, navigation, url) {
  const key = matchKey(tabId);
  const matches = url.startsWith(extensionUrl) ? [] : findMatches(url, await getRules());
  if (!isLatest(tabId, navigation)) return;
  if (!matches.length) {
    await chrome.storage.session.remove(key);
    return;
  }

  const token = crypto.randomUUID();
  let redirected = false;
  try {
    await chrome.storage.session.set({ [key]: { token, matches } }).catch(async (error) => {
      console.warn("Could not save block details", error);
      await chrome.storage.session.remove(key).catch(() => {});
    });
    const tab = await chrome.tabs.get(tabId);
    if (isLatest(tabId, navigation) && (tab.pendingUrl || tab.url) === url) {
      await chrome.tabs.update(tabId, { url: blockedFragmentUrl + token });
      redirected = true;
    }
  } finally {
    if (!redirected) await chrome.storage.session.remove(key);
  }
}

function processNavigation(tabId, navigation, url) {
  navigation.work = checkNavigation(tabId, navigation, url)
    .catch((error) => console.warn("Could not check tab navigation", error))
    .finally(() => {
      if (navigations.get(tabId) !== navigation) return;
      const nextUrl = navigation.nextUrl;
      if (nextUrl === undefined) {
        navigations.delete(tabId);
        return;
      }
      navigation.nextUrl = undefined;
      processNavigation(tabId, navigation, nextUrl);
    });
}

function queueNavigation(tabId, url) {
  if (!url || url === blockedUrl || url.startsWith(blockedFragmentUrl)) return;
  const pending = navigations.get(tabId);
  if (pending) {
    pending.nextUrl = url;
    return;
  }

  const navigation = { nextUrl: undefined };
  navigations.set(tabId, navigation);
  processNavigation(tabId, navigation, url);
}

function releaseTab(tabId) {
  const navigation = navigations.get(tabId);
  navigations.delete(tabId);
  void (navigation?.work ?? Promise.resolve())
    .then(() => chrome.storage.session.remove(matchKey(tabId)))
    .catch((error) => console.warn("Could not clear tab match", error));
}

chrome.tabs.onUpdated.addListener((tabId, { url }) => queueNavigation(tabId, url));
chrome.tabs.onRemoved.addListener(releaseTab);
chrome.tabs.onReplaced.addListener((addedTabId, removedTabId) => {
  releaseTab(removedTabId);
  void chrome.tabs.get(addedTabId).then((tab) => {
    if (!navigations.has(addedTabId)) queueNavigation(addedTabId, tab.pendingUrl || tab.url);
  }).catch(() => {
    // The replacement tab can close before Chrome returns it.
  });
});

async function changeRule(action, rule) {
  const key = rule.type === "keyword" ? "blockedWords" : "blockingRules";
  const stored = await chrome.storage.sync.get(key);
  const current = readRules(stored);
  if (action === "add" && current.some((entry) => sameRule(rule, entry))) {
    return { status: "duplicate" };
  }
  const updated = action === "add"
    ? [...current, rule]
    : current.filter((entry) => entry.type !== rule.type || entry.value !== rule.value);
  await chrome.storage.sync.set({
    [key]: key === "blockedWords" ? updated.map((entry) => entry.value) : updated,
  });
  ruleSnapshot = undefined;
  return { status: "saved" };
}

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (sender.id !== chrome.runtime.id || sender.url !== chrome.runtime.getURL("index.html")) return;
  if (message?.action !== "add" && message?.action !== "remove") return;
  const { type, value } = message.rule ?? {};
  if (typeof value !== "string") return;
  const rule = message.action === "remove" && type === "keyword"
    ? { type, value }
    : createRule(type, value);
  if (!rule) {
    respond({ status: "invalid" });
    return;
  }
  const save = ruleWrites.then(() => changeRule(message.action, rule));
  ruleWrites = save.catch(() => {});
  void save.then(respond, () => respond({ status: "error" }));
  return true;
});

chrome.runtime.onInstalled.addListener(() => {
  void chrome.storage.local.remove("blockedKeys")
    .catch((error) => console.warn("Could not clear legacy block details", error));
});

// Clear the survey URL registered by earlier versions whenever the worker starts.
chrome.runtime.setUninstallURL("", () => {
  const error = chrome.runtime.lastError;
  if (error) console.warn("Could not clear legacy uninstall URL", error.message);
});
