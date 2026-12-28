// Tests for contact.html (IB-10). Run with: node --test tests/contact.test.js
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const root = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const contact = read("contact.html");
const blog = read("blog.html");

// Returns the body of a CSS rule for a selector, with whitespace normalised.
function cssRule(html, selector) {
  const re = new RegExp(`(^|\\n)${selector} \\{([^}]*)\\}`);
  const match = html.match(re);
  assert.ok(match, `CSS rule "${selector}" not found`);
  return match[2].split("\n").map((l) => l.trim()).filter(Boolean).join(" ");
}

// Returns the opening tag of the element with the given id.
function tagWithId(html, id) {
  const match = html.match(new RegExp(`<(\\w+)[^>]*\\bid="${id}"[^>]*>`));
  assert.ok(match, `element with id "${id}" not found`);
  return match[0];
}

test("U1/U7: contact.html is an HTML5 skeleton with title Contact", () => {
  assert.match(contact, /^(<!--[\s\S]*?-->\s*)?<!DOCTYPE html>/i);
  assert.match(contact, /<html lang="en">/);
  assert.match(contact, /<meta charset="utf-8">/);
  assert.match(contact, /<meta name="viewport" content="width=device-width, initial-scale=1">/);
  assert.match(contact, /<title>Contact<\/title>/);
});

test("U2: page shows a clickable mailto link to contact@example.com", () => {
  assert.match(contact, /<a href="mailto:contact@example.com">contact@example\.com<\/a>/);
});

test("U3/U8: name, email and message fields are labelled and required", () => {
  const fields = [
    { id: "name", tag: "input", type: "text" },
    { id: "email", tag: "input", type: "email" },
    { id: "message", tag: "textarea" },
  ];
  for (const f of fields) {
    const label = new RegExp(`<label for="${f.id}">[^<]+<\\/label>`);
    assert.match(contact, label, `missing <label for="${f.id}">`);
    const el = tagWithId(contact, f.id);
    assert.match(el, new RegExp(`^<${f.tag}\\b`), `#${f.id} should be a <${f.tag}>`);
    assert.match(el, /\brequired\b/, `#${f.id} should be required`);
    if (f.type) assert.match(el, new RegExp(`type="${f.type}"`), `#${f.id} should be type="${f.type}"`);
  }
});

test("U4: header and footer CSS match blog.html and footer shows current year", () => {
  for (const selector of ["header", "footer"]) {
    assert.equal(cssRule(contact, selector), cssRule(blog, selector), `${selector} CSS differs from blog.html`);
  }
  assert.equal(cssRule(contact, "header"), "background-color: skyblue; color: black; padding: 10px;");
  assert.equal(cssRule(contact, "footer"), "background-color: red; color: black; padding: 10px;");
  assert.match(contact, /<footer>[\s\S]*<span id="year"><\/span>[\s\S]*<\/footer>/);
  assert.match(contact, /getElementById\("year"\)\.textContent = new Date\(\)\.getFullYear\(\);/);
});

test("U5 support: inputs are sized to fit inside main (width 100%, border-box)", () => {
  const rule = cssRule(contact, "\\.contact-form input,\\n\\.contact-form textarea");
  assert.match(contact, /\.contact-form input,\s*\.contact-form textarea \{/);
  assert.match(rule, /width: 100%/);
  assert.match(rule, /box-sizing: border-box/);
  assert.match(contact, /main \{[^}]*max-width: 960px/);
});

test("U6/U8: existing files are unchanged and tests.html still has <title>", () => {
  assert.match(read("tests.html"), /<title>/);
  const changed = execFileSync(
    "git",
    ["diff", "--name-only", "HEAD", "--", "tests.html", "test.js", ".github"],
    { cwd: root, encoding: "utf8" }
  ).trim();
  assert.equal(changed, "", `existing files changed by IB-10: ${changed}`);
});
