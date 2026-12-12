import assert from "node:assert/strict";
import { test } from "node:test";
import { createRule, findMatches, previewRule, readRules, sameRule } from "../scripts/rules.js";

test("keeps legacy case-insensitive full-URL keyword rules", () => {
  const rules = readRules({ blockedWords: ["Social", "example.com", null, "", " spaced "] });
  assert.deepEqual(findMatches("https://other.test/?next=EXAMPLE.COM/SOCIAL", rules), rules.slice(0, 2));
  assert.equal(rules[2].value, " spaced ");
  assert.ok(sameRule(rules[0], createRule("keyword", "social")));
});

test("site rules save only the canonical hostname and respect domain boundaries", () => {
  const rule = createRule("site", "https://Example.com.:443/path?token=private#fragment");
  assert.deepEqual(rule, { type: "site", value: "example.com" });
  for (const url of ["http://example.com:8000", "https://cdn.example.com/a", "https://example.com./"]) {
    assert.deepEqual(findMatches(url, [rule]), [rule]);
  }
  for (const url of ["https://myexample.com", "https://example.com.other.test", "https://other.test/?q=example.com"]) {
    assert.deepEqual(findMatches(url, [rule]), []);
  }
  assert.equal(createRule("site", "https://bücher.example").value, "xn--bcher-kva.example");
  assert.equal(createRule("site", "http://[::1]:3000").value, "[::1]");
});

test("section rules match host, port, and case-sensitive path boundaries", () => {
  const rule = createRule("section", "example.com:8080/Shorts/?secret=123#private");
  assert.deepEqual(rule, { type: "section", value: "example.com:8080/Shorts" });
  assert.match(previewRule(rule), /example\.com:8080\/Shorts/);
  for (const url of ["http://example.com:8080/Shorts?anything", "https://example.com:8080/Shorts/example"]) {
    assert.deepEqual(findMatches(url, [rule]), [rule]);
  }
  for (const url of [
    "https://example.com/Shorts",
    "https://other.example.com:8080/Shorts",
    "https://example.com:8080/Shortstories",
    "https://example.com:8080/shorts",
    "https://example.com:8080/?next=/Shorts",
  ]) {
    assert.deepEqual(findMatches(url, [rule]), []);
  }
  const encoded = createRule("section", "example.com/a%2fb");
  assert.deepEqual(findMatches("https://example.com/a%2Fb/next", [encoded]), [encoded]);
  assert.deepEqual(findMatches("https://example.com/a/b", [encoded]), []);
});

test("invalid web rule inputs stay out of storage", () => {
  for (const value of ["", "ftp://example.com/path", "https://user:pass@example.com/", "some words"]) {
    assert.equal(createRule("site", value), null);
  }
  assert.equal(createRule("section", "example.com/?next=/foo"), null);
  assert.deepEqual(readRules({ blockedWords: 4, blockingRules: [null, { type: "unexpected" }] }), []);
});
