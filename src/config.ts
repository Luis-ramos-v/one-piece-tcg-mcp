export type AppConfig = {
  optcgApiBase: string;
  httpTimeoutMs: number;
  cacheTtlSeconds: number;
};

const DEFAULT_BASE = "https://optcgapi.com";

function parsePositiveInt(value: string | undefined, fallback: number): number {
  if (value === undefined || value === "") return fallback;
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export function loadConfig(): AppConfig {
  const base = process.env.OPTCG_API_BASE?.trim() || DEFAULT_BASE;
  return {
    optcgApiBase: base.replace(/\/+$/, ""),
    httpTimeoutMs: parsePositiveInt(process.env.HTTP_TIMEOUT_MS, 10_000),
    cacheTtlSeconds: parsePositiveInt(process.env.CACHE_TTL_SECONDS, 300),
  };
}
