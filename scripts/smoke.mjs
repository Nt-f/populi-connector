// Read-only smoke test against a real Populi (use a sandbox):
//   POPULI_SITE=https://yourschool.sandbox.populi.co POPULI_API_KEY=sk_sandbox_... node scripts/smoke.mjs
// Starts the built extension over stdio, like Claude Desktop does, and runs a
// few reads. It never proposes or applies an edit.
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

if (!process.env.POPULI_SITE || !process.env.POPULI_API_KEY) {
  console.error("Set POPULI_SITE and POPULI_API_KEY (a sandbox key).");
  process.exit(1);
}
const home = process.env.POPULI_CONNECTOR_HOME ?? mkdtempSync(join(tmpdir(), "populi-smoke-"));
const transport = new StdioClientTransport({
  command: process.execPath,
  args: [process.env.POPULI_SERVER ?? "dist/server/index.mjs"],
  env: { ...process.env, POPULI_CONNECTOR_HOME: home, POPULI_CONNECTOR_KEYSTORE: "file" },
});
const client = new Client({ name: "smoke", version: "1" }, { capabilities: { extensions: { "io.modelcontextprotocol/ui": { mimeTypes: ["text/html;profile=mcp-app"] } } } });
await client.connect(transport);
const steps = JSON.parse(process.argv[2] ?? "null") ?? [
  ["setup_test", {}],
  ["populi_read", { route: "academicterms.current" }],
  ["populi_read", { route: "people.index", params: { limit: 2 } }],
  ["populi_find_api", { query: "tags on a person" }],
];
for (const [name, args] of steps) {
  const r = await client.callTool({ name, arguments: args });
  const text = r.content.map((c) => c.text).join("\n");
  console.log(`\n## ${name} ${JSON.stringify(args)}${r.isError ? "  [ERROR]" : ""}\n${text.slice(0, 1500)}${text.length > 1500 ? `\n… (${text.length} chars)` : ""}`);
  if (name === "setup_test") console.log("sandbox:", r.structuredContent?.test?.sandbox);
}
await client.close();
