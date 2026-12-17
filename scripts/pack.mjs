// Packs dist/ into populi-connector.mcpb with the official mcpb tool,
// after checking the manifest.
import { execFileSync } from "node:child_process";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const mcpb = join(root, "node_modules/@anthropic-ai/mcpb/dist/cli/cli.js");
execFileSync(process.execPath, [mcpb, "validate", join(root, "dist/manifest.json")], { stdio: "inherit" });
execFileSync(process.execPath, [mcpb, "pack", join(root, "dist"), join(root, "populi-connector.mcpb")], { stdio: "inherit" });
