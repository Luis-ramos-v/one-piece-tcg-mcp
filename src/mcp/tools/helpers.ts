import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { OptcgHttpError } from "../../clients/optcgClient.js";

export function toolJsonResult(data: unknown): CallToolResult {
  return {
    content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
  };
}

export function toolError(message: string): CallToolResult {
  return {
    isError: true,
    content: [{ type: "text", text: message }],
  };
}

export async function runOptcg(
  fn: () => Promise<unknown>
): Promise<CallToolResult> {
  try {
    return toolJsonResult(await fn());
  } catch (e) {
    if (e instanceof OptcgHttpError) return toolError(e.message);
    return toolError(e instanceof Error ? e.message : String(e));
  }
}
