export function webUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url : null;
  } catch {
    return null;
  }
}

function hostname(url) {
  return url.hostname.replace(/\.$/, "");
}

function hostWithPort(url) {
  const host = hostname(url);
  return url.port ? `${host}:${url.port}` : host;
}

function canonicalPath(url) {
  return url.pathname.replace(/%[\da-f]{2}/gi, (escape) => escape.toUpperCase());
}

export function createRule(type, input) {
  const value = input.trim();
  if (!value) return null;
  if (type === "keyword") return { type, value };
  if (type !== "site" && type !== "section") return null;

  const hasScheme = /^[a-z][a-z\d+.-]*:\/\//i.test(value);
  const url = webUrl(hasScheme ? value : `https://${value}`);
  if (!url || url.username || url.password || /\s/.test(value)) return null;

  if (type === "site") return { type, value: hostname(url) };
  const pathname = canonicalPath(url);
  let end = pathname.length;
  while (end > 0 && pathname[end - 1] === "/") end--;
  const path = pathname.slice(0, end);
  if (!path) return null;
  return { type, value: hostWithPort(url) + path };
}

export function readRules({ blockedWords, blockingRules }) {
  const rules = Array.isArray(blockedWords)
    ? blockedWords.filter((value) => typeof value === "string" && value !== "")
        .map((value) => ({ type: "keyword", value }))
    : [];
  if (Array.isArray(blockingRules)) {
    rules.push(...blockingRules.filter((rule) =>
      (rule?.type === "site" || rule?.type === "section") &&
      typeof rule.value === "string" && rule.value !== ""
    ));
  }
  return rules;
}

export function sameRule(first, second) {
  return first.type === second.type && (first.type === "keyword"
    ? first.value.toLowerCase() === second.value.toLowerCase()
    : first.value === second.value);
}

export function findMatches(value, rules) {
  const url = webUrl(value);
  const lowerUrl = value.toLowerCase();
  const domain = url && hostname(url);
  const section = url && hostWithPort(url) + canonicalPath(url);

  return rules.filter((rule) => {
    if (rule.type === "keyword") return lowerUrl.includes(rule.value.toLowerCase());
    if (!url) return false;
    if (rule.type === "site") return domain === rule.value || domain.endsWith(`.${rule.value}`);
    return section === rule.value || section.startsWith(`${rule.value}/`);
  });
}

export function previewRule(rule) {
  if (rule.type === "site") return `Matches ${rule.value} and its subdomains.`;
  if (rule.type === "section") return `Matches ${rule.value} and pages under it.`;
  return `Matches “${rule.value}” anywhere in a URL.`;
}
