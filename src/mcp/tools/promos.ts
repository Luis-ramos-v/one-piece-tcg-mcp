import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { runOptcg } from "./helpers.js";
import type { ToolContext } from "./context.js";
import { FILTERED_QUERY_HINT } from "./queryHints.js";

const DOC_LINK = "https://optcgapi.com/documentation";

const optionalQuery = z.object({
  query: z.record(z.string(), z.string()).optional(),
});

/**
 * Single promo card by id uses GET /api/promos/card/{card_id}/ (verified against live API, e.g. P-001).
 */
export function registerOptcgPromosTools(
  server: McpServer,
  ctx: ToolContext
): void {
  server.registerTool(
    "optcg_promos_list_all",
    {
      description: `List all promo cards (documented path /api/allPromoCards/). If the API returns 404, the route may have changed — see ${DOC_LINK}.`,
      inputSchema: z.object({}),
    },
    async () =>
      runOptcg(() => ctx.client.getJson("/api/allPromoCards/"))
  );

  server.registerTool(
    "optcg_promos_search_filtered",
    {
      description: `Filtered promo cards (GET /api/promos/filtered/). ${FILTERED_QUERY_HINT} See ${DOC_LINK}.`,
      inputSchema: optionalQuery,
    },
    async ({ query }) =>
      runOptcg(() => ctx.client.getJson("/api/promos/filtered/", query))
  );

  server.registerTool(
    "optcg_promos_get_card",
    {
      description: `Get promo card(s) by card id (e.g. P-001). Uses GET /api/promos/card/{card_id}/. ${DOC_LINK}.`,
      inputSchema: z.object({
        card_id: z.string().min(1).describe("Promo card id, e.g. P-001"),
      }),
    },
    async ({ card_id }) =>
      runOptcg(() =>
        ctx.client.getJson(
          `/api/promos/card/${encodeURIComponent(card_id)}/`
        )
      )
  );

  server.registerTool(
    "optcg_promos_get_card_twoweeks",
    {
      description: `Promo card ~two-week window. Pass query key/values per ${DOC_LINK}.`,
      inputSchema: optionalQuery,
    },
    async ({ query }) =>
      runOptcg(() =>
        ctx.client.getJson("/api/promos/card/twoweeks/", query)
      )
  );
}
