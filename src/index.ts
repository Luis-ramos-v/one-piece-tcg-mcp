#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createOptcgClient } from "./clients/optcgClient.js";
import { loadConfig } from "./config.js";
import { createMcpServer } from "./mcp/server.js";
import { registerAllTools } from "./mcp/tools/registry.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(
  readFileSync(join(__dirname, "../package.json"), "utf8")
) as { version: string };

process.on("uncaughtException", (err) => {
  console.error("[one-piece-tcg-mcp] uncaughtException:", err);
  process.exit(1);
});

process.on("unhandledRejection", (reason) => {
  console.error("[one-piece-tcg-mcp] unhandledRejection:", reason);
  process.exit(1);
});

const config = loadConfig();
const client = createOptcgClient({ config });

const server = createMcpServer(pkg.version);
registerAllTools(server, { version: pkg.version, client });

const transport = new StdioServerTransport();
await server.connect(transport);
