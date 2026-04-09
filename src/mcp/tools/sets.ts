import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { runOptcg } from "./helpers.js";
import type { ToolContext } from "./context.js";
import { FILTERED_QUERY_HINT } from "./queryHints.js";

const DOC_LINK = "https://optcgapi.com/documentation";

const optionalQuery = z.object({
  query: z.record(z.string(), z.string()).optional(),
});

export function registerOptcgSetsTools(
  server: McpServer,
  ctx: ToolContext
): void {
  server.registerTool(
    "optcg_sets_list_all",
    {
      description: `List all booster sets from OPTCG API. Large JSON. See ${DOC_LINK}.`,
      inputSchema: z.object({}),
    },
    async () =>
      runOptcg(() => ctx.client.getJson("/api/allSets/"))
  );

  server.registerTool(
    "optcg_sets_list_all_cards",
    {
      description: `List all set (booster) cards — very large payload. Cache-friendly; use filters when possible. ${DOC_LINK}.`,
      inputSchema: z.object({}),
    },
    async () =>
      runOptcg(() => ctx.client.getJson("/api/allSetCards/"))
  );

  server.registerTool(
    "optcg_sets_get",
    {
      description: `Get one booster set by set id (e.g. OP-08). ${DOC_LINK}.`,
      inputSchema: z.object({
        set_id: z.string().min(1).describe("Set identifier, e.g. OP-08"),
      }),
    },
    async ({ set_id }) =>
      runOptcg(() =>
        ctx.client.getJson(`/api/sets/${encodeURIComponent(set_id)}/`)
      )
  );

  server.registerTool(
    "optcg_sets_get_card",
    {
      description: `Get all printings/rows for one card id (e.g. OP08-106). Returns a JSON array. ${DOC_LINK}.`,
      inputSchema: z.object({
        card_id: z
          .string()
          .min(1)
          .describe("Card id, e.g. OP01-001 or OP08-106"),
      }),
    },
    async ({ card_id }) =>
      runOptcg(() =>
        ctx.client.getJson(
          `/api/sets/card/${encodeURIComponent(card_id)}/`
        )
      )
  );

  server.registerTool(
    "optcg_sets_search_filtered",
    {
      description: `Filtered set cards (GET /api/sets/filtered/). Requires at least one filter param per API rules. ${FILTERED_QUERY_HINT} See ${DOC_LINK}.`,
      inputSchema: optionalQuery,
    },
    async ({ query }) =>
      runOptcg(() => ctx.client.getJson("/api/sets/filtered/", query))
  );

  server.registerTool(
    "optcg_sets_get_card_twoweeks",
    {
      description: `Set card data with ~two-week window. Pass API query parameters as key/value strings (see ${DOC_LINK}).`,
      inputSchema: optionalQuery,
    },
    async ({ query }) =>
      runOptcg(() =>
        ctx.client.getJson("/api/sets/card/twoweeks/", query)
      )
  );
}
