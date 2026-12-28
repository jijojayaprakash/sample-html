// Tests for the footer of blog.html (IB-13). Run with: node --test tests/blog.test.js
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const blog = fs.readFileSync(path.join(root, "blog.html"), "utf8");

// Returns the body of a CSS rule for a selector, with whitespace normalised.
function cssRule(html, selector) {
  const match = html.match(new RegExp(`(^|\\n)${selector} \\{([^}]*)\\}`));
  assert.ok(match, `CSS rule "${selector}" not found`);
  return match[2].split("\n").map((l) => l.trim()).filter(Boolean).join(" ");
}

test("IB-13: blog.html has exactly one footer", () => {
  assert.equal((blog.match(/<footer>/g) || []).length, 1);
  assert.equal((blog.match(/<\/footer>/g) || []).length, 1);
});

test("IB-13: footer says Shipline after the year, not Blog", () => {
  const footer = blog.match(/<footer>([\s\S]*?)<\/footer>/)[1];
  assert.ok(footer.includes('&copy; <span id="year"></span> Shipline'));
  assert.doesNotMatch(footer, /<\/span> Blog/);
});

test("IB-13: year script makes the footer read '© 2026 Shipline' in 2026", () => {
  const script = blog.match(/<script>([\s\S]*?)<\/script>/)[1];
  assert.match(script, /getElementById\("year"\)\.textContent = new Date\(\)\.getFullYear\(\);/);
  const span = { textContent: "" };
  const document = { getElementById: (id) => (id === "year" ? span : null) };
  class FixedDate extends Date {
    constructor() { super(2026, 5, 15); }
  }
  vm.runInNewContext(script, { document, Date: FixedDate });
  assert.equal(`© ${span.textContent} Shipline`, "© 2026 Shipline");
});

test("IB-13: footer text is centered without changing the shared footer rule", () => {
  assert.equal(cssRule(blog, "footer p"), "text-align: center;");
});

test("IB-13: the rest of the page is unchanged", () => {
  assert.match(blog, /<title>Blog<\/title>/);
  assert.match(blog, /<header>\s*<h1>Blog<\/h1>\s*<\/header>/);
  assert.equal((blog.match(/<article class="post">/g) || []).length, 3);
  assert.equal(cssRule(blog, "header"), "background-color: white; color: black; padding: 10px;");
  assert.equal(cssRule(blog, "footer"), "background-color: red; color: black; padding: 10px;");
});

test("IB-15: header background is white", () => {
  assert.equal(cssRule(blog, "header"), "background-color: white; color: black; padding: 10px;");
  assert.doesNotMatch(blog, /skyblue/);
  assert.match(blog, /<header>\s*<h1>Blog<\/h1>\s*<\/header>/);
});
