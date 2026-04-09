import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { runOptcg } from "./helpers.js";
import type { ToolContext } from "./context.js";
import { FILTERED_QUERY_HINT } from "./queryHints.js";

const DOC_LINK = "https://optcgapi.com/documentation";

const optionalQuery = z.object({
  query: z.record(z.string(), z.string()).optional(),
});

export function registerOptcgDecksTools(
  server: McpServer,
  ctx: ToolContext
): void {
  server.registerTool(
    "optcg_decks_list_all",
    {
      description: `List all starter decks. ${DOC_LINK}.`,
      inputSchema: z.object({}),
    },
    async () =>
      runOptcg(() => ctx.client.getJson("/api/allDecks/"))
  );

  server.registerTool(
    "optcg_decks_list_all_cards",
    {
      description: `List all starter-deck cards — large payload. ${DOC_LINK}.`,
      inputSchema: z.object({}),
    },
    async () =>
      runOptcg(() => ctx.client.getJson("/api/allSTCards/"))
  );

  server.registerTool(
    "optcg_decks_get",
    {
      description: `Get one starter deck by id (e.g. ST-01). ${DOC_LINK}.`,
      inputSchema: z.object({
        st_id: z.string().min(1).describe("Starter deck id"),
      }),
    },
    async ({ st_id }) =>
      runOptcg(() =>
        ctx.client.getJson(`/api/decks/${encodeURIComponent(st_id)}/`)
      )
  );

  server.registerTool(
    "optcg_decks_get_card",
    {
      description: `Get starter-deck card rows by card id. ${DOC_LINK}.`,
      inputSchema: z.object({
        card_id: z.string().min(1).describe("Card id for ST line"),
      }),
    },
    async ({ card_id }) =>
      runOptcg(() =>
        ctx.client.getJson(
          `/api/decks/card/${encodeURIComponent(card_id)}/`
        )
      )
  );

  server.registerTool(
    "optcg_decks_search_filtered",
    {
      description: `Filtered starter-deck cards (GET /api/decks/filtered/). ${FILTERED_QUERY_HINT} See ${DOC_LINK}.`,
      inputSchema: optionalQuery,
    },
    async ({ query }) =>
      runOptcg(() => ctx.client.getJson("/api/decks/filtered/", query))
  );

  server.registerTool(
    "optcg_decks_get_card_twoweeks",
    {
      description: `Starter-deck card ~two-week window. Pass query key/values per ${DOC_LINK}.`,
      inputSchema: optionalQuery,
    },
    async ({ query }) =>
      runOptcg(() =>
        ctx.client.getJson("/api/decks/card/twoweeks/", query)
      )
  );
}
