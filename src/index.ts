// Entry point: Claude Desktop starts this over stdio.
import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import { createServer } from "./server.ts";

const { server } = await createServer();
await server.connect(new StdioServerTransport());
process.stdin.on("close", () => process.exit(0));
