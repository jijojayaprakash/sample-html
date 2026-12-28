// Tests for the static pages at the repository root (IB-11).
// Run with: node tests/improvements.test.js
const assert = require("assert");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const read = (name) => fs.readFileSync(path.join(root, name), "utf8");

const tests = [];
const test = (name, fn) => tests.push({ name, fn });

// tests.html: the CI workflow greps for <title>.
test("tests.html keeps a <title> element", () => {
  assert.match(read("tests.html"), /<title>[^<]+<\/title>/);
});

// blog.html: header, posts grid, footer with year script.
test("blog.html renders header, posts grid and footer with year script", () => {
  const html = read("blog.html");
  assert.match(html, /<header>\s*<h1>Blog<\/h1>\s*<\/header>/);
  assert.match(html, /<section class="posts" id="posts">/);
  assert.strictEqual((html.match(/<article class="post">/g) || []).length, 3);
  assert.match(html, /<footer>[\s\S]*<span id="year"><\/span>[\s\S]*<\/footer>/);
  assert.match(html, /getElementById\("year"\)\.textContent = new Date\(\)\.getFullYear\(\);/);
});

// improvements.html: exists and is a valid HTML5 skeleton.
test("improvements.html exists at the root with an HTML5 skeleton", () => {
  const html = read("improvements.html");
  assert.match(html, /^<!DOCTYPE html>/);
  assert.match(html, /<html lang="en">/);
  assert.match(html, /<meta charset="utf-8">/);
  assert.match(html, /<title>[^<]+<\/title>/);
});

// improvements.html: red header with h1, footer with current year.
test("improvements.html follows the site look: red header with h1 and year footer", () => {
  const html = read("improvements.html");
  assert.match(html, /header \{\s*background-color: red;/);
  assert.match(html, /<header>\s*<h1>[^<]+<\/h1>\s*<\/header>/);
  assert.match(html, /footer \{\s*background-color: red;/);
  assert.match(html, /<footer>[\s\S]*<span id="year"><\/span>[\s\S]*<\/footer>/);
  assert.match(html, /getElementById\("year"\)\.textContent = new Date\(\)\.getFullYear\(\);/);
});

// improvements.html: exactly one list with exactly three short ideas.
test("improvements.html has exactly one ul with exactly three short li items", () => {
  const html = read("improvements.html");
  assert.strictEqual((html.match(/<ul[\s>]/g) || []).length, 1);
  const body = html.match(/<ul>([\s\S]*?)<\/ul>/);
  assert.ok(body, "ul element not found");
  const items = [...body[1].matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => m[1].trim());
  assert.strictEqual(items.length, 3);
  for (const item of items) {
    assert.match(item, /^[A-Z].*\.$/, `not a sentence: ${item}`);
    assert.ok(item.split(/\s+/).length <= 20, `too long: ${item}`);
  }
});

// improvements.html: no external resources or network requests.
test("improvements.html loads no external resource", () => {
  const html = read("improvements.html");
  assert.doesNotMatch(html, /<(script|img|link|iframe|video|audio|source|object|embed)\b[^>]*\b(src|href|data)=/i);
  assert.doesNotMatch(html, /<link\b/i);
  assert.doesNotMatch(html, /https?:\/\/|\/\/[a-z0-9.-]+\.[a-z]{2,}/i);
  assert.doesNotMatch(html, /@import|url\(/i);
});

let failed = 0;
for (const t of tests) {
  try {
    t.fn();
    console.log(`ok - ${t.name}`);
  } catch (err) {
    failed++;
    console.log(`not ok - ${t.name}\n  ${err.message}`);
  }
}
console.log(`${tests.length - failed}/${tests.length} passed`);
process.exitCode = failed ? 1 : 0;
