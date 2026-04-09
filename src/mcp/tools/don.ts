import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { runOptcg } from "./helpers.js";
import type { ToolContext } from "./context.js";
import { FILTERED_QUERY_HINT } from "./queryHints.js";

const DOC_LINK = "https://optcgapi.com/documentation";

const optionalQuery = z.object({
  query: z.record(z.string(), z.string()).optional(),
});

export function registerOptcgDonTools(
  server: McpServer,
  ctx: ToolContext
): void {
  server.registerTool(
    "optcg_don_list_all",
    {
      description: `List all Don!! cards. ${DOC_LINK}.`,
      inputSchema: z.object({}),
    },
    async () =>
      runOptcg(() => ctx.client.getJson("/api/allDonCards/"))
  );

  server.registerTool(
    "optcg_don_search_filtered",
    {
      description: `Filtered Don!! cards (GET /api/don/filtered/). ${FILTERED_QUERY_HINT} See ${DOC_LINK}.`,
      inputSchema: optionalQuery,
    },
    async ({ query }) =>
      runOptcg(() => ctx.client.getJson("/api/don/filtered/", query))
  );
}
