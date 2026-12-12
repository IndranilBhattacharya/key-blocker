import { createRule, findMatches, readRules, sameRule } from "./rules.js";

const extensionUrl = chrome.runtime.getURL("");
const blockedUrl = chrome.runtime.getURL("key-blocked.html");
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

async function checkNavigation(tabId, navigation) {
  if (navigations.get(tabId) !== navigation) return;
  const rules = await getRules();
  const matches = findMatches(navigation.url, rules);
  if (!matches.length || navigations.get(tabId) !== navigation) return;

  const token = crypto.randomUUID();
  const key = matchKey(tabId);
  await chrome.storage.session.set({ [key]: { token, matches } });
  let redirected = false;
  try {
    const tab = await chrome.tabs.get(tabId);
    if (navigations.get(tabId) === navigation && (tab.pendingUrl || tab.url) === navigation.url) {
      await chrome.tabs.update(tabId, { url: `${blockedUrl}#${token}` });
      redirected = true;
    }
  } finally {
    if (!redirected) await chrome.storage.session.remove(key);
  }
}

chrome.tabs.onUpdated.addListener((tabId, { url }) => {
  if (!url || url.startsWith(extensionUrl)) return;
  const previous = navigations.get(tabId);
  const navigation = { url };
  navigation.work = (previous?.work ?? Promise.resolve())
    .then(() => checkNavigation(tabId, navigation))
    .catch((error) => console.warn("Could not block tab", error))
    .finally(() => {
      if (navigations.get(tabId) === navigation) navigations.delete(tabId);
    });
  navigations.set(tabId, navigation);
});

chrome.tabs.onRemoved.addListener((tabId) => {
  const navigation = navigations.get(tabId);
  navigations.delete(tabId);
  void (navigation?.work ?? Promise.resolve())
    .then(() => chrome.storage.session.remove(matchKey(tabId)))
    .catch((error) => console.warn("Could not clear tab match", error));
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
  if (sender.url !== chrome.runtime.getURL("index.html")) return;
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

void chrome.runtime.setUninstallURL(
  "https://docs.google.com/forms/d/e/1FAIpQLSdR1FwGwYqUt1qeA6mdTcIZVbhh8PgCt1sKUEwJbBZzI7KgGw/viewform?usp=pp_url"
).catch((error) => console.warn("Could not register uninstall feedback", error));
