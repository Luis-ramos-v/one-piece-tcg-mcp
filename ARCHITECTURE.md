# Architecture: One Piece TCG MCP + OPTCG API

This document scaffolds how this repository can fetch **One Piece TCG** card data from [OPTCG API](https://optcgapi.com/) and expose it through an **MCP** (Model Context Protocol) server.

**Canonical API docs:** [https://optcgapi.com/documentation](https://optcgapi.com/documentation)

## Goals

- Treat [optcgapi.com](https://optcgapi.com/) as the **source of truth** for card metadata, pricing snapshots, and image URLs.
- Keep **HTTP concerns** (URLs, retries, parsing) separate from **MCP concerns** (tools, resources, prompts).
- Make it easy to add more endpoints later (sets, filtered queries, bulk lists) without rewriting the MCP surface.

## External API — official usage (from documentation)

Per [OPTCG API Documentation](https://optcgapi.com/documentation):

- **Read-only:** Consumption only; **GET** requests only (no writes to their database).
- **No authentication** required; the API is open.
- **Fair use:** Avoid excessive daily calls — the service is hosted on a personal VPS; cache aggressively and batch work where possible.
- **Trademarks:** One Piece / OPTCG data are trademarks of Eiichiro Oda, Bandai, Shonen Jump, and Viz Media (as stated on the docs site).

## External API — base URL and endpoint inventory

**Base:** `https://optcgapi.com`

The documentation organizes routes into **Sets**, **Starter Decks**, **Promos**, and **Don!!**. The HTML docs use dropdowns for per-route details; **query parameters and response schemas for `filtered` and `twoweeks` routes** should be confirmed in the UI on that page or by probing with GET + fixtures.

### Set endpoints

| Path | Typical use (for this MCP) |
|------|----------------------------|
| `GET /api/allSets/` | List all booster sets |
| `GET /api/allSetCards/` | Bulk set-card catalog |
| `GET /api/sets/{set_id}/` | Cards or metadata for one set id |
| `GET /api/sets/card/{card_id}/` | All printings/rows for one card id (e.g. `OP01-001`, `OP08-106`) |
| `GET /api/sets/filtered/` | Filtered set cards (see live docs for params) |
| `GET /api/sets/card/twoweeks/` | Card-related data with ~two-week window (see live docs) |

### Starter deck (ST) endpoints

| Path | Typical use |
|------|-------------|
| `GET /api/allDecks/` | List starter decks |
| `GET /api/allSTCards/` | Bulk ST card catalog |
| `GET /api/decks/{st_id}/` | One starter deck |
| `GET /api/decks/card/{card_id}/` | ST card by id |
| `GET /api/decks/filtered/` | Filtered ST cards |
| `GET /api/decks/card/twoweeks/` | ST card / pricing window variant |

### Promo endpoints

| Path | Typical use |
|------|-------------|
| `GET /api/allPromoCards/` | All promo cards |
| `GET /api/promos/filtered/` | Filtered promos |
| `GET /api/promos/card/` | Promo card lookup (path may require id or query — verify in docs) |
| `GET /api/promos/card/twoweeks/` | Promo two-week variant |

### Don!! endpoints

| Path | Typical use |
|------|-------------|
| `GET /api/allDonCards/` | All Don!! cards |
| `GET /api/don/filtered/` | Filtered Don!! cards |

### Card-by-ID (booster set line) — primary integration

- **Pattern:** `GET https://optcgapi.com/api/sets/card/{card_id}/` (docs example: `OP01-001`)
- **Example:** [https://optcgapi.com/api/sets/card/OP08-106/](https://optcgapi.com/api/sets/card/OP08-106/)
- **Response shape:** JSON **array** of one or more **printings / SKUs** for the same `card_set_id` (e.g. standard, parallel, alternate-set SP). Each object includes fields such as `card_name`, `set_name`, `set_id`, `rarity`, `card_text`, `card_color`, `card_type`, costs, power, `card_image`, prices, and `date_scraped`.

### Implementation notes

- **Rate limits:** Not specified numerically on the doc page; treat as “be conservative” and implement caching + backoff.
- **Field stability:** Validate `null` vs missing keys by card type (e.g. `life`) using fixtures across several ids.
- **Promo card URL:** The docs list `/api/promos/card/` without a `{id}` segment in the summary; resolve the exact pattern from the documentation dropdown or a test request before hard-coding.

## High-level system diagram

```mermaid
flowchart LR
  subgraph clients [MCP clients]
    Cursor[Cursor / IDE]
    Other[Other MCP hosts]
  end

  subgraph mcp [This repo - MCP server]
    MCP[MCP layer - tools & resources]
    Svc[Card service - domain types & orchestration]
    HTTP[HTTP client - OPTCG API]
  end

  subgraph external [External]
    API[optcgapi.com]
  end

  Cursor --> MCP
  Other --> MCP
  MCP --> Svc
  Svc --> HTTP
  HTTP --> API
```

## Layered architecture

| Layer | Responsibility | Should not |
|-------|----------------|------------|
| **MCP** | Register tools/resources, map user intent to service calls, format replies for LLMs | Embed raw `fetch` URLs or parse JSON ad hoc in every handler |
| **Service** | Normalize API rows into domain models, pick “primary” printing if needed, apply business rules | Know MCP wire protocol details |
| **HTTP client** | Base URL, paths, timeouts, retries, status handling, optional ETag/caching headers | Expose MCP types |
| **Types** | Zod/TypeScript interfaces for API + domain models | Contain side effects |

### Suggested package / folder layout (Node/TypeScript)

```
src/
  index.ts              # MCP server entry (stdio or HTTP transport)
  mcp/
    server.ts           # McpServer setup, register capabilities
    tools/
      registry.ts       # register all tools; may re-export from submodules
      sets.ts           # booster set routes → tools
      decks.ts          # starter deck routes → tools
      promos.ts         # promo routes → tools
      don.ts            # Don!! routes → tools
    resources/
      card.ts           # optional: resource URI for a cached card snapshot
  services/
    optcgService.ts     # orchestration + normalization; or split by domain (setService, …)
  clients/
    optcgClient.ts      # low-level GET per route family (or optcg/sets.ts, decks.ts, …)
  types/
    optcgApi.ts         # raw API row type (matches API fields)
    domain.ts           # normalized Card, Printing, PriceSnapshot
  config.ts             # base URL, timeouts, feature flags
```

Adjust naming if you prefer a single `src/tools/` tree without splitting `mcp/`.

## Domain model (conceptual)

The API returns **multiple rows per logical card ID** (different art / set / rarity lines). The MCP layer can either:

1. **Expose raw variants** — return the full array for transparency, or  
2. **Normalize** — map to `Card` + `printings[]` with a default printing (e.g. non-parallel base) for “quick answer” tools.

Recommended normalized shape:

- **`Card`** — stable id `card_set_id`, shared text/stats if identical across printings, list of **`Printing`** entries.
- **`Printing`** — `card_name` (display may differ), `set_id`, `set_name`, `rarity`, `card_image`, prices, `date_scraped`.

## MCP tools ↔ API mapping

**Yes — architecturally, every documented GET route maps to a dedicated MCP tool** (one HTTP endpoint per tool). That keeps tool descriptions aligned with [the API docs](https://optcgapi.com/documentation), makes parameters explicit per route, and avoids a single opaque “catch-all” URL tool that encourages abuse.

**Naming:** Use a stable prefix such as `optcg_` plus a short verb and scope, e.g. `optcg_sets_list`, `optcg_sets_get_card`. Exact strings can follow your MCP host’s naming limits; the table below is the logical map.

### Booster sets (`/api/...` under sets)

| API | Proposed MCP tool (logical name) | Inputs (conceptual) |
|-----|----------------------------------|----------------------|
| `GET /api/allSets/` | `optcg_sets_list_all` | none |
| `GET /api/allSetCards/` | `optcg_sets_list_all_cards` | none (large payload — document in tool description; cache aggressively) |
| `GET /api/sets/{set_id}/` | `optcg_sets_get` | `set_id` |
| `GET /api/sets/card/{card_id}/` | `optcg_sets_get_card` | `card_id` (e.g. `OP08-106`) |
| `GET /api/sets/filtered/` | `optcg_sets_search_filtered` | params TBD from docs (e.g. filters, pagination) |
| `GET /api/sets/card/twoweeks/` | `optcg_sets_get_card_twoweeks` | params TBD from docs (likely `card_id` ± window) |

### Starter decks (`/api/decks/...`, `/api/all...`)

| API | Proposed MCP tool | Inputs |
|-----|-------------------|--------|
| `GET /api/allDecks/` | `optcg_decks_list_all` | none |
| `GET /api/allSTCards/` | `optcg_decks_list_all_cards` | none (large — cache) |
| `GET /api/decks/{st_id}/` | `optcg_decks_get` | `st_id` |
| `GET /api/decks/card/{card_id}/` | `optcg_decks_get_card` | `card_id` |
| `GET /api/decks/filtered/` | `optcg_decks_search_filtered` | params TBD |
| `GET /api/decks/card/twoweeks/` | `optcg_decks_get_card_twoweeks` | params TBD |

### Promos

| API | Proposed MCP tool | Inputs |
|-----|-------------------|--------|
| `GET /api/allPromoCards/` | `optcg_promos_list_all` | none |
| `GET /api/promos/filtered/` | `optcg_promos_search_filtered` | params TBD |
| `GET /api/promos/card/...` | `optcg_promos_get_card` | resolve id/query from docs |
| `GET /api/promos/card/twoweeks/` | `optcg_promos_get_card_twoweeks` | params TBD |

### Don!!

| API | Proposed MCP tool | Inputs |
|-----|-------------------|--------|
| `GET /api/allDonCards/` | `optcg_don_list_all` | none |
| `GET /api/don/filtered/` | `optcg_don_search_filtered` | params TBD |

### Alternative (optional): fewer tools

If you want a **smaller tool surface** for the model, you can collapse **list-all** and **filtered** behind internal helpers but expose only:

- **Card resolution:** `optcg_sets_get_card`, `optcg_decks_get_card`, `optcg_promos_get_card` (+ `twoweeks` variants if needed).
- **Discovery:** one `optcg_search` tool that branches on `product_line` (`sets` | `decks` | `promos` | `don`) and `mode` (`filtered` | …).

Document the tradeoff: fewer tools means richer input schemas and more branching in one handler.

### Non-tool capabilities

| Capability | Purpose |
|------------|---------|
| **Resources (optional)** | e.g. `optcg://sets/card/{id}` mirroring `optcg_sets_get_card` for clients that prefer resources. |
| **Prompts (optional)** | Deck-building or rules help — orthogonal to API mapping. |

Version tool names and JSON Schema for inputs once you lock param details from the docs dropdowns.

## Cross-cutting concerns

- **Caching:** In-memory TTL cache (keyed by `card_set_id`) to reduce duplicate calls during a session; respect `date_scraped` when explaining price freshness to users.
- **Errors:** Map HTTP 4xx/5xx and JSON parse failures to clear MCP error content; never leak stack traces to the model by default.
- **Observability:** Structured logs for request URL, status, and latency (no secrets).
- **Testing:** Contract tests against **recorded fixtures** (check in sanitized JSON samples) so CI does not depend on live API availability.

## Configuration

| Variable | Example | Notes |
|----------|---------|--------|
| `OPTCG_API_BASE` | `https://optcgapi.com` | Override for mocks or future mirrors |
| `HTTP_TIMEOUT_MS` | `10000` | Per-request timeout |
| `CACHE_TTL_SECONDS` | `300` | Tunable per environment |

## Implementation order

1. **`optcgClient`** — shared GET helper (base URL, timeout, errors); add **route methods** as thin wrappers (sets, decks, promos, don).  
2. **`optcgService` (or domain services)** — normalize responses where multiple printings exist; pass through JSON for bulk list endpoints if normalization is unnecessary.  
3. **MCP tools — phased:**  
   - **P0:** `optcg_sets_get_card`, `optcg_sets_get`, `optcg_sets_list_all` (smallest slice that enables “card + set context”).  
   - **P1:** Remaining set tools + parallel **deck** tools (`optcg_decks_*`).  
   - **P2:** **Promo** and **Don!!** tools + `filtered` / `twoweeks` once parameters are known from fixtures/docs.  
4. **Fixtures + tests** — one fixture per route family; CI does not call the live API every run.  
5. **Resources/prompts** — optional, after core tools work.

## Open questions

- Exact **query parameters** and semantics for `filtered` and `twoweeks` routes (per dropdown on [the docs](https://optcgapi.com/documentation)).
- Correct **promo card** URL pattern (`/api/promos/card/` vs id suffix).
- **Legal / attribution** when echoing card text or image URLs in MCP responses (beyond the trademark notice on the API site).
- Whether this MCP server should run **stdio** (local) only or also **streamable HTTP** for remote hosts.

---

*Endpoint inventory aligns with [OPTCG API Documentation](https://optcgapi.com/documentation); extend with param/response detail from the site’s per-endpoint sections or captured fixtures.*
