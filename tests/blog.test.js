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
  assert.equal(cssRule(blog, "header"), "background-color: skyblue; color: black; padding: 10px;");
  assert.equal(cssRule(blog, "footer"), "background-color: red; color: black; padding: 10px;");
});

test("SHIP-16: header background is sky blue", () => {
  assert.equal(cssRule(blog, "header"), "background-color: skyblue; color: black; padding: 10px;");
  assert.doesNotMatch(blog, /background-color: yellow/);
  assert.match(blog, /<header>\s*<h1>Blog<\/h1>\s*<\/header>/);
});

test("IB-17: footer stays red and differs from the header only in background colour", () => {
  assert.match(cssRule(blog, "footer"), /background-color: red;/);
  const strip = (r) => r.replace(/background-color: \w+;/, "").trim();
  assert.equal(strip(cssRule(blog, "header")), strip(cssRule(blog, "footer")));
});

// WCAG relative luminance and contrast ratio for the named colours used in the header.
function luminance(name) {
  const rgb = { white: [255, 255, 255], black: [0, 0, 0], red: [255, 0, 0], yellow: [255, 255, 0], skyblue: [135, 206, 235] }[name];
  assert.ok(rgb, `colour "${name}" not handled by the contrast check`);
  const [r, g, b] = rgb.map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

test("IB-16: black text on the red header and footer is at least 4.5:1 (WCAG AA)", () => {
  const [hi, lo] = [luminance("black"), luminance("red")].sort((a, b) => b - a);
  const ratio = (hi + 0.05) / (lo + 0.05);
  assert.ok(ratio >= 4.5, `black on red contrast ${ratio.toFixed(2)}:1 is below 4.5:1`);
  assert.match(cssRule(blog, "footer"), /color: black;/);
  assert.match(cssRule(blog, "footer"), /background-color: red;/);
});

test("IB-16: tests.html, test.js and .github/ are unchanged since IB-15", () => {
  const { execFileSync } = require("node:child_process");
  const changed = execFileSync(
    "git",
    ["diff", "--name-only", "HEAD~1", "HEAD", "--", "tests.html", "test.js", ".github"],
    { cwd: root, encoding: "utf8" }
  ).trim();
  assert.equal(changed, "", `files changed by IB-16: ${changed}`);
});

test("IB-15/U6: header text has at least 4.5:1 contrast (WCAG AA)", () => {
  const rule = cssRule(blog, "header");
  const fg = rule.match(/(?:^| )color: (\w+);/)[1];
  const bg = rule.match(/background-color: (\w+);/)[1];
  const [hi, lo] = [luminance(fg), luminance(bg)].sort((a, b) => b - a);
  const ratio = (hi + 0.05) / (lo + 0.05);
  assert.ok(ratio >= 4.5, `header contrast ${ratio.toFixed(2)}:1 is below 4.5:1`);
});
