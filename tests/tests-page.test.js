// Tests for the footer of tests.html (SHIP-17). Run with: node --test tests/tests-page.test.js
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const page = fs.readFileSync(path.join(root, "tests.html"), "utf8");

// Returns the body of a CSS rule for a selector, with whitespace normalised.
function cssRule(html, selector) {
  const match = html.match(new RegExp(`(^|\\n)${selector} \\{([^}]*)\\}`));
  assert.ok(match, `CSS rule "${selector}" not found`);
  return match[2].split("\n").map((l) => l.trim()).filter(Boolean).join(" ");
}

test("SHIP-17: tests.html has exactly one footer with '© <year> Shipline'", () => {
  assert.equal((page.match(/<footer>/g) || []).length, 1);
  assert.equal((page.match(/<\/footer>/g) || []).length, 1);
  const footer = page.match(/<footer>([\s\S]*?)<\/footer>/)[1];
  assert.ok(footer.includes('&copy; <span id="year"></span> Shipline'));
});

test("SHIP-17: year script makes the footer read '© 2026 Shipline' in 2026", () => {
  const script = page.match(/<script>([\s\S]*?)<\/script>/)[1];
  assert.ok(script.includes('getElementById("year").textContent = new Date().getFullYear();'));
  const span = { textContent: "" };
  const document = { getElementById: (id) => (id === "year" ? span : null) };
  class FixedDate extends Date {
    constructor() { super(2026, 5, 15); }
  }
  vm.runInNewContext(script, { document, Date: FixedDate });
  assert.equal(`© ${span.textContent} Shipline`, "© 2026 Shipline");
});

test("SHIP-17: the rest of the page is unchanged and no index.html exists", () => {
  assert.match(page, /<title>Sample HTML<\/title>/);
  assert.match(page, /<header>\s*<h1>Sample HTML<\/h1>\s*<\/header>/);
  assert.ok(page.includes("<p>Welcome to Sample HTML</p>"));
  assert.ok(page.includes('<a href="mailto:contact@example.com">contact@example.com</a>'));
  assert.equal(cssRule(page, "header"), "background-color: red; color: black; padding: 10px;");
  assert.equal(fs.existsSync(path.join(root, "index.html")), false);
});
