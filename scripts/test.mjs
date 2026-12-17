// Bundles the tests (so .html and .json imports resolve like in the real
// build) and runs them with node's test runner.
import { build } from "esbuild";
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const files = readdirSync(join(root, "test")).filter((f) => f.endsWith(".test.ts"));
await build({
  entryPoints: files.map((f) => join(root, "test", f)),
  outdir: join(root, "build/test"),
  outExtension: { ".js": ".mjs" },
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node20",
  loader: { ".html": "text", ".md": "text" },
  packages: "external",
  logLevel: "warning",
});
const r = spawnSync(process.execPath, ["--test", ...files.map((f) => join(root, "build/test", f.replace(/\.ts$/, ".mjs")))], { stdio: "inherit" });
process.exit(r.status ?? 1);
