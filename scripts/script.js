import { createRule, previewRule, readRules, webUrl } from "./rules.js";

const form = document.getElementById("ruleForm");
const preview = document.getElementById("rulePreview");
const input = document.getElementById("keyWordInput");
const addButton = document.getElementById("addKeywords");
const tabButton = document.getElementById("activeTabIcon");
const tabImage = document.getElementById("tabIcon");
const list = document.getElementById("blackListContainer");
const listHeading = document.getElementById("blackListDesc");
const status = document.getElementById("ruleStatus");
const ruleKeys = ["blockedWords", "blockingRules"];
const fieldText = {
  keyword: ["Type a keyword to block…", "Matches text anywhere in a URL."],
  site: ["Enter a site, e.g. example.com", "Blocks a site and its subdomains."],
  section: ["Enter a section, e.g. example.com/feed", "Blocks a path and pages under it."],
};
let popupBusy = false;
let refreshSequence = 0;
let toast;
let toastTimer;

function currentRule() {
  return createRule(form.elements.ruleType.value, input.value);
}

function renderPreview() {
  const [placeholder, hint] = fieldText[form.elements.ruleType.value];
  const rule = currentRule();
  input.placeholder = placeholder;
  preview.textContent = rule ? previewRule(rule) : hint;
  preview.title = preview.textContent;
  addButton.disabled = popupBusy || !rule;
}

function notify(message, type) {
  status.textContent = message;
  toast?.remove();
  clearTimeout(toastTimer);
  toast = document.createElement("div");
  toast.className = `toast-msg-${type} slide-in-top`;
  toast.setAttribute("aria-hidden", "true");
  toast.textContent = message;
  document.body.append(toast);
  toastTimer = setTimeout(() => toast.remove(), 2400);
}

async function renderList() {
  const sequence = ++refreshSequence;
  const rules = readRules(await chrome.storage.sync.get(ruleKeys));
  if (sequence !== refreshSequence) return;
  list.replaceChildren();
  listHeading.hidden = rules.length === 0;
  if (!rules.length) {
    const empty = document.createElement("span");
    empty.className = "text-center";
    empty.textContent = "You are free to browse 🤓";
    list.append(empty);
  }
  for (const rule of rules) {
    const badge = document.createElement("div");
    badge.className = "word-badge";
    badge.title = `${rule.type}: ${rule.value}`;
    if (rule.type !== "keyword") {
      const type = document.createElement("span");
      type.className = "word-type";
      type.textContent = rule.type;
      badge.append(type);
    }
    const value = document.createElement("span");
    value.className = "word-holder";
    value.textContent = rule.value;
    const remove = document.createElement("button");
    remove.type = "button";
    remove.setAttribute("aria-label", `Remove ${rule.type}: ${rule.value}`);
    const icon = document.createElement("span");
    icon.className = "material-icons";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = "close";
    remove.append(icon);
    remove.addEventListener("click", () => {
      if (!popupBusy && prompt('Please type "confirm" to remove the rule') === "confirm") {
        void saveRule("remove", rule);
      }
    });
    badge.append(value, remove);
    list.append(badge);
  }
  list.classList.toggle("scrollable-bottom-grad", list.scrollHeight > list.clientHeight);
}

function refreshList() {
  return renderList().catch(() => notify("Could not load the blocklist.", "error"));
}

async function saveRule(action, rule) {
  if (popupBusy) return false;
  popupBusy = true;
  tabButton.disabled = true;
  renderPreview();
  try {
    const { status: outcome } = await chrome.runtime.sendMessage({ action, rule });
    if (outcome === "duplicate") {
      notify("This rule is already on your blocklist.", "success");
      return false;
    }
    if (outcome !== "saved") throw new Error("Rule was not saved");
    await refreshList();
    return true;
  } catch {
    notify("Could not save your change. Try again.", "error");
    return false;
  } finally {
    popupBusy = false;
    tabButton.disabled = false;
    renderPreview();
  }
}

form.addEventListener("input", renderPreview);
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const submittedValue = input.value;
  const rule = currentRule();
  if (rule && await saveRule("add", rule) &&
      input.value === submittedValue && form.elements.ruleType.value === rule.type) {
    input.value = "";
    renderPreview();
  }
});

async function prepareTabButton() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const url = webUrl(tab?.url);
  if (!url) return;
  const rule = createRule("site", url.href);
  if (!rule) return;
  const fallbackImage = "/assets/images/earth-globe.png";
  tabImage.addEventListener("error", () => { tabImage.src = fallbackImage; }, { once: true });
  tabImage.src = tab.favIconUrl || fallbackImage;
  tabButton.title = `Add ${rule.value} to your blocklist`;
  tabButton.setAttribute("aria-label", tabButton.title);
  tabButton.hidden = false;
  tabButton.addEventListener("click", () => { void saveRule("add", rule); });
}

renderPreview();
void refreshList();
void prepareTabButton().catch(() => {});
chrome.extension.isAllowedIncognitoAccess((allowed) => {
  if (allowed) document.getElementById("incognitoMsg").remove();
});
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "sync" && ruleKeys.some((key) => key in changes)) void refreshList();
});
