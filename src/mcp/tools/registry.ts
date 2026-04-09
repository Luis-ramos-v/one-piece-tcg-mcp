import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { ToolContext } from "./context.js";
import { registerOptcgDecksTools } from "./decks.js";
import { registerOptcgDonTools } from "./don.js";
import { registerOptcgPromosTools } from "./promos.js";
import { registerOptcgSetsTools } from "./sets.js";

export type { ToolContext } from "./context.js";

export function registerAllTools(server: McpServer, ctx: ToolContext): void {
  registerOptcgSetsTools(server, ctx);
  registerOptcgDecksTools(server, ctx);
  registerOptcgPromosTools(server, ctx);
  registerOptcgDonTools(server, ctx);

  server.registerTool(
    "optcg_ping",
    {
      description:
        "Health check. Returns ok and server version. Use to verify the MCP server is running.",
    },
    async () => ({
      content: [
        {
          type: "text",
          text: JSON.stringify({ ok: true, version: ctx.version }),
        },
      ],
    })
  );
}
