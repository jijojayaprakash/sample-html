// Tests for contact.html (Jira IB-10). Plain Node, no dependencies:
// run with `node tests/contact.test.js` from the repository root.
const assert = require("assert");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

const contact = read("contact.html");
const blog = read("blog.html");
const tests = read("tests.html");

const tests_ = [];
const test = (name, fn) => tests_.push({ name, fn });

// Returns the CSS rule block for a selector, e.g. "header { ... }".
const cssRule = (html, selector) => {
  const match = html.match(new RegExp(`(^|\\n)${selector} \\{([^}]*)\\}`));
  return match ? match[2].replace(/\s+/g, " ").trim() : null;
};

test("contact.html exists and has title Contact", () => {
  assert.ok(contact.length > 0, "contact.html is empty or missing");
  assert.match(contact, /<title>Contact<\/title>/);
});

test("contact.html has an h1 Contact inside the header", () => {
  assert.match(contact, /<header>\s*<h1>Contact<\/h1>\s*<\/header>/);
});

test("contact.html has a mailto link to contact@example.com", () => {
  assert.match(contact, /<a href="mailto:contact@example\.com">contact@example\.com<\/a>/);
});

test("contact.html has the viewport meta tag and lang=en", () => {
  assert.match(contact, /<html lang="en">/);
  assert.match(contact, /<meta name="viewport" content="width=device-width, initial-scale=1">/);
});

test("contact.html has the footer year script", () => {
  assert.match(contact, /<span id="year"><\/span>/);
  assert.match(contact, /document\.getElementById\("year"\)\.textContent = new Date\(\)\.getFullYear\(\);/);
});

test("contact.html shares the red header/footer and centred main styles with blog.html", () => {
  for (const selector of ["body", "header", "footer", "main"]) {
    const expected = cssRule(blog, selector);
    assert.ok(expected, `blog.html has no ${selector} rule`);
    assert.strictEqual(cssRule(contact, selector), expected, `${selector} rule differs from blog.html`);
  }
});

test("tests.html still has a <title> (CI grep step)", () => {
  assert.match(tests, /<title>/);
});

let failed = 0;
for (const { name, fn } of tests_) {
  try {
    fn();
    console.log(`ok - ${name}`);
  } catch (err) {
    failed += 1;
    console.log(`not ok - ${name}\n  ${err.message}`);
  }
}
console.log(`${tests_.length - failed} passed, ${failed} failed`);
process.exitCode = failed === 0 ? 0 : 1;
