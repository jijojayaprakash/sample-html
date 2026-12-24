// Tests for the Subscribe button in blog.html (IB-12). Run with: node --test tests/blog.test.js
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const blog = read("blog.html");

// Returns the body of a CSS rule for a selector, with whitespace normalised.
function cssRule(html, selector) {
  const re = new RegExp(`(^|\\n)${selector} \\{([^}]*)\\}`);
  const match = html.match(re);
  assert.ok(match, `CSS rule "${selector}" not found`);
  return match[2].split("\n").map((l) => l.trim()).filter(Boolean).join(" ");
}

test("Subscribe link sits in the header after the h1", () => {
  const header = blog.match(/<header class="site-header">([\s\S]*?)<\/header>/);
  assert.ok(header, "header.site-header not found");
  assert.match(header[1], /<h1>Blog<\/h1>\s*<a class="subscribe-button" href="https:\/\/example\.com\/subscribe">Subscribe<\/a>/);
  assert.equal(blog.match(/class="subscribe-button"/g).length, 1);
});

test("Subscribe button is #16a34a with white text", () => {
  const rule = cssRule(blog, "\\.subscribe-button");
  assert.match(rule, /background-color: #16a34a/);
  assert.match(rule, /(^|[\s;])color: (#fff|white)/);
});

test("header.site-header is a space-between flex row", () => {
  const rule = cssRule(blog, "header\\.site-header");
  assert.match(rule, /display: flex/);
  assert.match(rule, /justify-content: space-between/);
});

test("plain header and footer rules are unchanged", () => {
  const expected = "background-color: red; color: black; padding: 10px;";
  assert.equal(cssRule(blog, "header"), expected);
  assert.equal(cssRule(blog, "footer"), expected);
});

test("rest of blog.html is intact", () => {
  assert.match(blog, /<title>Blog<\/title>/);
  assert.equal(blog.match(/<article class="post">/g).length, 3);
  assert.match(blog, /getElementById\("year"\)\.textContent = new Date\(\)\.getFullYear\(\);/);
});

test("only blog.html gets the button", () => {
  for (const file of ["contact.html", "tests.html"]) {
    const html = read(file);
    assert.doesNotMatch(html, /subscribe-button/);
    assert.doesNotMatch(html, /example\.com\/subscribe/);
  }
});
