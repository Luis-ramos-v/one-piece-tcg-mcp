# One Piece TCG MCP Server

A [Model Context Protocol (MCP)](https://modelcontextprotocol.io/) server that exposes **One Piece Trading Card Game** card and catalog data to AI assistants (for example [Cursor](https://cursor.com/)). Data is fetched read-only from the public **[OPTCG API](https://optcgapi.com/)** ([documentation](https://optcgapi.com/documentation)).

## What it does

- Runs as a **stdio MCP server** (stdin/stdout JSON-RPC). Your editor or MCP host launches `node` with the compiled entry script; there is no separate HTTP server to configure for normal use.
- Registers **tools** whose names start with `optcg_`: booster **sets**, **starter decks**, **promos**, **Don!!** cards, plus **`optcg_ping`** for a quick health check.
- Returns **pretty-printed JSON** from the API as tool results (card lookups, set lists, filtered queries when you pass query parameters, and so on).

This repository does not store a full card database; it relays requests to OPTCG API. Please use it responsibly: the API is **GET-only**, requires **no API key**, and is hosted on a small server—**cache** and **avoid unnecessary bulk calls** (see [fair-use notes](https://optcgapi.com/documentation) on the API site).

## Requirements

- [Node.js](https://nodejs.org/) **20+**
- Network access to `https://optcgapi.com` for live data

## Run locally

### 1. Install dependencies

From the project root:

```powershell
npm install
```

### 2. Build

```powershell
npm run build
```

This compiles TypeScript to `dist/`. The MCP entry point is `dist/index.js`.

### 3. Smoke test (optional)

```powershell
npm test
```

### 4. Wire the MCP host (Cursor)

Configure your MCP client to start the server with Node. Example for **Cursor** user settings (`Cursor Settings` → `MCP` → add server, or edit the MCP config file Cursor uses on your machine):

```json
{
  "mcpServers": {
    "one-piece-tcg": {
      "command": "node",
      "args": ["C:/full/path/to/one-piece-tcg-mcp/dist/index.js"]
    }
  }
}
```

Replace `C:/full/path/to/one-piece-tcg-mcp` with the **absolute path** to your clone of this repository (forward slashes are fine on Windows). After saving, restart Cursor or reload MCP so the new server appears.

**Alternative:** from the repo root, after `npm run build`, you can run `npm link` once (global) and then use `"command": "one-piece-tcg-mcp"` with empty `args` if that binary is on your `PATH`—only do this if you understand `npm link` and PATH implications.

Do **not** pipe normal log output to **stdout** when the server is running; the MCP protocol owns stdout. Diagnostics from this server go to **stderr** only.

## Configuration (environment variables)

| Variable | Default | Purpose |
|----------|---------|---------|
| `OPTCG_API_BASE` | `https://optcgapi.com` | API origin (change for testing or mirrors). |
| `HTTP_TIMEOUT_MS` | `10000` | Per-request timeout in milliseconds. |
| `CACHE_TTL_SECONDS` | `300` | In-memory GET cache TTL (reduces repeat calls during a session). |

Set these in the environment of the process that launches `node` (Cursor/MCP host env, shell profile, or OS settings).

## Tools overview

| Prefix | Role |
|--------|------|
| `optcg_ping` | Health check; returns server version. |
| `optcg_sets_*` | Booster sets: list all sets, all set cards, one set, one card id, filtered search, two-week window route. |
| `optcg_decks_*` | Starter decks: parallel to sets. |
| `optcg_promos_*` | Promo cards (including single-card by id). |
| `optcg_don_*` | Don!! cards. |

Tools that map to **filtered** or **twoweeks** API routes accept an optional **`query`** object: string keys and string values, forwarded as URL query parameters. Exact parameter names are defined by the [OPTCG API documentation](https://optcgapi.com/documentation) for each route.

**Filtered searches:** URL query keys are **not** always the same as field names in JSON card objects. In particular, use **`color`** (e.g. `Black`, `Red`) for color filters—**not** `card_color` (that name appears on responses but is ignored as a query key). Example: `{ "color": "Black", "card_type": "Leader" }`. The `/api/sets/filtered/` endpoint also requires at least one filter parameter; invalid combinations may return an error object instead of an array.

For deeper design notes (layering, endpoint map, caching ideas), see [ARCHITECTURE.md](ARCHITECTURE.md).

## Development

| Script | Command |
|--------|---------|
| Build | `npm run build` |
| Run server (stdio; blocks) | `npm start` |
| Tests | `npm test` |

## Legal / trademarks

One Piece and the One Piece Trading Card Game are trademarks of their respective owners. This project is an independent tool and is not affiliated with Bandai or the API operator. Support the official game, manga, and anime.

## License

MIT (see [package.json](package.json)).
