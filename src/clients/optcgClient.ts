import type { AppConfig } from "../config.js";

export class OptcgHttpError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly bodyPreview?: string
  ) {
    super(message);
    this.name = "OptcgHttpError";
  }
}

type CacheEntry = {
  expiresAt: number;
  data: unknown;
};

export type OptcgClientOptions = {
  config: AppConfig;
  fetchImpl?: typeof fetch;
};

export function createOptcgClient(options: OptcgClientOptions): OptcgClient {
  return new OptcgClient(options.config, options.fetchImpl ?? globalThis.fetch);
}

export class OptcgClient {
  private readonly cache = new Map<string, CacheEntry>();

  constructor(
    private readonly config: AppConfig,
    private readonly fetchImpl: typeof fetch
  ) {}

  /** GET JSON from a path starting with `/api/...`. Optional query merged into the URL. */
  async getJson(
    path: string,
    query?: Record<string, string>
  ): Promise<unknown> {
    const url = this.buildUrl(path, query);
    const cacheKey = url.toString();
    const ttlMs = this.config.cacheTtlSeconds * 1000;
    const now = Date.now();
    const hit = this.cache.get(cacheKey);
    if (hit && hit.expiresAt > now) {
      return hit.data;
    }

    const res = await this.fetchImpl(url, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(this.config.httpTimeoutMs),
    });

    const text = await res.text();
    if (!res.ok) {
      const preview =
        text.length > 500 ? `${text.slice(0, 500)}…` : text || undefined;
      throw new OptcgHttpError(
        `OPTCG API ${res.status} ${res.statusText}${preview ? `: ${preview}` : ""}`,
        res.status,
        preview
      );
    }

    let data: unknown;
    try {
      data = text.length === 0 ? null : JSON.parse(text);
    } catch {
      throw new OptcgHttpError(
        "OPTCG API returned non-JSON response",
        res.status,
        text.slice(0, 200)
      );
    }

    this.cache.set(cacheKey, { data, expiresAt: now + ttlMs });
    return data;
  }

  private buildUrl(path: string, query?: Record<string, string>): URL {
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    const url = new URL(normalizedPath, `${this.config.optcgApiBase}/`);
    if (query) {
      for (const [k, v] of Object.entries(query)) {
        if (v !== undefined) url.searchParams.set(k, v);
      }
    }
    return url;
  }
}
