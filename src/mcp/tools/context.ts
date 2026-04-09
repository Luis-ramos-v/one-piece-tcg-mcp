import type { OptcgClient } from "../../clients/optcgClient.js";

export type ToolContext = {
  version: string;
  client: OptcgClient;
};
