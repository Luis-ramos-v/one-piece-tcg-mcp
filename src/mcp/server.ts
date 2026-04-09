import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

const SERVER_NAME = "one-piece-tcg-mcp";

const INSTRUCTIONS = `One Piece TCG MCP server backed by optcgapi.com (GET-only, be respectful of request volume). Tools are named optcg_sets_* , optcg_decks_* , optcg_promos_* , optcg_don_* ; use optcg_ping for a health check. Pass optional query key/values for filtered and twoweeks routes per API docs.`;

export function createMcpServer(version: string): McpServer {
  return new McpServer(
    { name: SERVER_NAME, version },
    {
      capabilities: { tools: {} },
      instructions: INSTRUCTIONS,
    }
  );
}
