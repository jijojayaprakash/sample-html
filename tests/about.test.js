// Tests for about.html (IB-9). Run with: node --test tests/
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const about = fs.readFileSync(path.join(root, "about.html"), "utf8");
const blog = fs.readFileSync(path.join(root, "blog.html"), "utf8");

// Returns the inner HTML of the first element matching the given opening tag pattern.
function section(html, openTag, closeTag) {
  const start = html.search(openTag);
  assert.notEqual(start, -1, `missing ${openTag}`);
  const end = html.indexOf(closeTag, start);
  assert.notEqual(end, -1, `unclosed ${openTag}`);
  return html.slice(start, end);
}

function cssRule(css, selector) {
  const match = css.match(new RegExp(`(^|\\n)${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} \\{([^}]*)\\}`));
  assert.ok(match, `missing CSS rule ${selector}`);
  return match[2];
}

test("about.html is a complete HTML document", () => {
  assert.match(about, /^(<!--[\s\S]*?-->\s*)?<!DOCTYPE html>/i);
  assert.match(about, /<html lang="en">/);
  assert.match(about, /<meta charset="utf-8">/);
  assert.match(about, /<meta name="viewport" content="width=device-width, initial-scale=1">/);
  const title = about.match(/<title>([^<]*)<\/title>/);
  assert.ok(title && title[1].trim().length > 0, "title must be non-empty");
});

test("page has an About intro section and a team section", () => {
  const intro = section(about, /<section class="about" id="about">/, "</section>");
  assert.match(intro, /<h2>About us<\/h2>/);
  assert.match(intro, /<p>[^<]+<\/p>/);

  const team = section(about, /<section class="team" id="team">/, "</section>");
  assert.match(team, /<h2>Our team<\/h2>/);
});

test("team section has at least three member cards with photo, name and role", () => {
  const team = section(about, /<section class="team" id="team">/, "</section>");
  const cards = team.split('<article class="team-member">').slice(1);
  assert.ok(cards.length >= 3, `expected >= 3 cards, found ${cards.length}`);
  for (const [i, card] of cards.entries()) {
    const body = card.split("</article>")[0];
    const img = body.match(/<img class="team-member-photo"[^>]*>/);
    assert.ok(img, `card ${i + 1} has no photo`);
    const alt = img[0].match(/alt="([^"]*)"/);
    assert.ok(alt && alt[1].trim().length > 0, `card ${i + 1} photo has empty alt`);
    assert.match(body, /<h3>[^<]+<\/h3>/, `card ${i + 1} has no name heading`);
    assert.match(body, /<p class="team-member-role">[^<]+<\/p>/, `card ${i + 1} has no role`);
  }
});

test("team grid wraps on narrow screens without horizontal scrolling", () => {
  const grid = cssRule(about, ".team-members");
  assert.match(grid, /display:\s*grid/);
  assert.match(grid, /grid-template-columns:\s*repeat\(auto-fill,\s*minmax\(\d+px,\s*1fr\)\)/);
  // Photos must scale with their card, and no fixed-width element may force overflow.
  assert.match(cssRule(about, ".team-member-photo"), /width:\s*100%/);
  assert.doesNotMatch(about, /width:\s*\d{4,}px/);
});

test("footer shows the current year once, using the same script as blog.html", () => {
  const yearSpans = about.match(/id="year"/g) || [];
  assert.equal(yearSpans.length, 1);
  const script = 'document.getElementById("year").textContent = new Date().getFullYear();';
  assert.ok(about.includes(script), "year script missing");
  assert.ok(blog.includes(script), "blog.html year script changed; test assumption broken");
  assert.match(about, /<footer>[\s\S]*id="year"[\s\S]*<\/footer>/);
});

test("about page matches blog.html styling: red header/footer and centred 960px main", () => {
  for (const selector of ["header", "footer"]) {
    const rule = cssRule(about, selector);
    assert.match(rule, /background-color:\s*red;/);
    assert.match(rule, /color:\s*black;/);
    assert.equal(cssRule(about, selector), cssRule(blog, selector));
  }
  const main = cssRule(about, "main");
  assert.match(main, /max-width:\s*960px;/);
  assert.match(main, /margin:\s*0 auto;/);
  assert.equal(main, cssRule(blog, "main"));
});
