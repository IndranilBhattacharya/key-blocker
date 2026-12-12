const keywordContainer = document.getElementById("keywordContainer");
const heading = document.querySelector(".section-title");
const closeButton = document.getElementById("closeTabBtn");

const tab = await chrome.tabs.getCurrent();
closeButton.addEventListener("click", () => {
  if (tab?.id !== undefined) void chrome.tabs.remove(tab.id);
  else window.close();
});

const matchKey = `blockedTab:${tab?.id}`;
const token = location.hash.slice(1);
const { [matchKey]: result } = await chrome.storage.session.get(matchKey).catch(() => ({}));
if (!token || result?.token !== token || !result.matches?.length) {
  heading.textContent = "The matching rule is no longer available.";
} else {
  if (result.matches.some((rule) => rule.type !== "keyword")) {
    heading.textContent = "Matching Rules";
  }
  for (const rule of result.matches) {
    const badge = document.createElement("div");
    badge.className = "key-badge";
    badge.title = rule.value;
    const value = document.createElement("span");
    value.className = "key-holder";
    value.textContent = rule.value;
    badge.append(value);
    keywordContainer.append(badge);
  }
}
