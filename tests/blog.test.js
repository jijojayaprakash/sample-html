// Tests for the blog.html footer (IB-13). Run with: node --test tests/blog.test.js
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const root = path.join(__dirname, "..");
const blog = fs.readFileSync(path.join(root, "blog.html"), "utf8");

const footerParagraph = /<p>&copy; <span id="year">[^<]*<\/span> [^<]*<\/p>/;

test("blog.html has exactly one footer element", () => {
  assert.equal((blog.match(/<footer[\s>]/g) || []).length, 1);
  assert.equal((blog.match(/<\/footer>/g) || []).length, 1);
});

test("footer reads \u00a9 2026 Shipline without JavaScript", () => {
  const footer = blog.match(/<footer>([\s\S]*?)<\/footer>/);
  assert.ok(footer, "footer not found");
  assert.ok(footer[1].includes('&copy; <span id="year">2026</span> Shipline'));
});

test("year script is still present", () => {
  assert.ok(blog.includes('document.getElementById("year").textContent = new Date().getFullYear();'));
});

test("footer CSS rule is unchanged", () => {
  const match = blog.match(/(^|\n)footer \{([^}]*)\}/);
  assert.ok(match, "footer CSS rule not found");
  const rule = match[2].split("\n").map((l) => l.trim()).filter(Boolean).join(" ");
  assert.equal(rule, "background-color: red; color: black; padding: 10px;");
});

test("nothing but the footer paragraph differs from HEAD", () => {
  const head = execFileSync("git", ["show", "HEAD:blog.html"], { cwd: root, encoding: "utf8" });
  const normalise = (html) => html.replace(footerParagraph, "<p>FOOTER</p>");
  assert.ok(normalise(head).includes("<p>FOOTER</p>"), "footer paragraph not found in HEAD");
  assert.equal(normalise(blog), normalise(head));
});
