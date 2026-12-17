// Turns docs/*.md into guide pages on the website (site/guide-*.html), using
// the site's header, footer and stylesheet. Run: node scripts/build-site-docs.mjs
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { marked } from "marked";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const docs = join(root, "docs");
const site = join(root, "site");

// Order and short names for the guide's own menu.
const PAGES = [
  ["README.md", "guide.html", "Start here"],
  ["install.md", "guide-install.html", "Install"],
  ["getting-a-key.md", "guide-key.html", "Getting a key"],
  ["examples.md", "guide-examples.html", "What you can ask"],
  ["safety-and-privacy.md", "guide-safety.html", "Safety and privacy"],
  ["troubleshooting.md", "guide-troubleshooting.html", "Troubleshooting"],
];
const known = new Set(readdirSync(docs).filter((f) => f.endsWith(".md")));
for (const f of known) if (!PAGES.some(([m]) => m === f)) console.warn(`docs/${f} isn't in the guide menu`);

const DL = "https://github.com/Nt-f/populi-connector/releases/latest/download/populi-connector.mcpb";
const REPO = "https://github.com/Nt-f/populi-connector";
const target = Object.fromEntries(PAGES.map(([md, html]) => [md, html]));
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const slug = (s) =>
  s
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");

// GitHub-style heading ids, so the docs' own "#section" links work.
marked.use({
  renderer: {
    heading({ tokens, depth }) {
      const text = this.parser.parseInline(tokens);
      return `<h${depth} id="${slug(text)}">${text}</h${depth}>\n`;
    },
    link({ href, title, tokens }) {
      const text = this.parser.parseInline(tokens);
      let h = href;
      const m = h.match(/^([\w-]+\.md)(#.*)?$/);
      if (m && target[m[1]]) h = target[m[1]] + (m[2] ?? "");
      const ext = /^https?:/.test(h);
      return `<a href="${esc(h)}"${title ? ` title="${esc(title)}"` : ""}${ext ? ' rel="noopener"' : ""}>${text}</a>`;
    },
  },
});

const nav = (current) =>
  PAGES.map(([, html, name]) => `<li><a href="${html}"${html === current ? ' aria-current="page"' : ""}>${name}</a></li>`).join("");

for (const [md, html, name] of PAGES) {
  const src = readFileSync(join(docs, md), "utf8");
  const title = (src.match(/^#\s+(.+)$/m)?.[1] ?? name).replace(/[*`]/g, "");
  let body = marked.parse(src);
  // The guide's short version is the first thing people need: give it its own card.
  body = body.replace(/<h2 id="the-short-version">([\s\S]*?)(?=<h2 |<blockquote|$)/, (m) =>
    `<section class="quickstart" aria-label="Quick start">${m.replace(/<h2 id="the-short-version">[^<]*<\/h2>/, '<h2 id="the-short-version">Get started in 4 steps</h2>')}<div class="btn-row"><a class="btn btn-start" href="guide-install.html">Install it now</a><a class="btn btn-quiet" style="color:inherit;border-color:currentColor" href="${DL}">Download the extension</a></div><p class="downloads" data-downloads hidden></p></section>\n`,
  );
  const page = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)} · Populi connector for Claude</title>
  <meta name="claude:search" content="${esc(`Part of the plain-language guide for the Populi connector for Claude, an open-source extension for school staff: ${name.toLowerCase()}. Written for non-technical registrars, admissions and office staff.`)}">
  <meta name="color-scheme" content="light dark">
  <link rel="icon" type="image/png" href="icon.png">
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>
  <header class="site-header">
    <div class="wrap">
      <a class="brand" href="index.html">
        <img src="icon.png" alt="" width="34" height="34">
        <span>Populi connector for Claude <small>An open-source community project</small></span>
      </a>
      <nav class="site-nav" aria-label="Main">
        <ul>
          <li><a href="index.html#how">How it works</a></li>
          <li><a href="guide.html" aria-current="page">Guide</a></li>
          <li><a href="admins.html">For Populi admins</a></li>
          <li><a href="${REPO}">Source code</a></li>
        </ul>
      </nav>
    </div>
  </header>
  <main id="main" class="guide">
    <div class="wrap guide-wrap">
      <nav class="guide-nav" aria-label="Guide"><p>Guide</p><ul>${nav(html)}</ul></nav>
      <article class="prose">
${body}
      </article>
    </div>
  </main>
  <footer class="site-footer">
    <div class="wrap">
      <div>
        <p><strong>Independent project.</strong> Populi connector for Claude is a community project. It is not made, endorsed or supported by Populi or by Anthropic.</p>
      </div>
    </div>
  </footer>
  <script src="downloads.js" defer></script>
</body>
</html>
`;
  writeFileSync(join(site, html), page);
  console.log(`site/${html}  (${md})`);
}
