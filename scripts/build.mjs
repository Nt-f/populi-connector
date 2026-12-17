// Builds the extension into dist/:
//   1. each UI view (src/ui/*.ts) into one self-contained HTML page (build/ui/*.html)
//   2. the server (src/index.ts) into one file, dist/server/index.js, with the
//      catalog, seed notes and the UI pages inlined. No node_modules ship.
import { build } from "esbuild";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
rmSync(join(root, "dist"), { recursive: true, force: true });
mkdirSync(join(root, "build/ui"), { recursive: true });

for (const [name, title] of [["setup", "Populi setup"], ["edit", "Populi change"]]) {
  const r = await build({
    entryPoints: [join(root, `src/ui/${name}.ts`)],
    bundle: true,
    format: "iife",
    platform: "browser",
    target: "es2020",
    minify: true,
    write: false,
    legalComments: "none",
  });
  const js = r.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
  writeFileSync(
    join(root, `build/ui/${name}.html`),
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title></head><body><div id="app"></div><script>${js}</script></body></html>`,
  );
}

await build({
  entryPoints: [join(root, "src/index.ts")],
  outfile: join(root, "dist/server/index.mjs"),
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node20",
  minify: false,
  legalComments: "none",
  loader: { ".html": "text", ".md": "text" },
  banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" },
});
cpSync(join(root, "manifest.json"), join(root, "dist/manifest.json"));
cpSync(join(root, "assets/icon.png"), join(root, "dist/icon.png"));
cpSync(join(root, "README.md"), join(root, "dist/README.md"));
const size = (f) => (readFileSync(join(root, f)).length / 1024).toFixed(0) + " KB";
console.log(`dist/server/index.mjs ${size("dist/server/index.mjs")}, setup.html ${size("build/ui/setup.html")}, edit.html ${size("build/ui/edit.html")}`);
