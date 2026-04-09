import assert from "node:assert/strict";
import { afterEach, describe, it, mock } from "node:test";
import { loadConfig } from "../config.js";
import { createOptcgClient, OptcgHttpError } from "./optcgClient.js";

describe("OptcgClient", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("parses JSON on 200", async () => {
    const data = { hello: "world" };
    globalThis.fetch = mock.fn(async () => {
      return new Response(JSON.stringify(data), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }) as unknown as typeof fetch;

    const client = createOptcgClient({
      config: loadConfig(),
    });

    const out = await client.getJson("/api/sets/card/OP08-106/");
    assert.deepEqual(out, data);
  });

  it("throws OptcgHttpError on 404", async () => {
    globalThis.fetch = mock.fn(async () => {
      return new Response("Not Found", { status: 404, statusText: "Not Found" });
    }) as unknown as typeof fetch;

    const client = createOptcgClient({
      config: loadConfig(),
    });

    await assert.rejects(
      () => client.getJson("/api/missing/"),
      (e: unknown) => e instanceof OptcgHttpError && e.status === 404
    );
  });

  it("appends query string", async () => {
    let capturedUrl = "";
    globalThis.fetch = mock.fn(async (input: string | URL) => {
      capturedUrl = String(input);
      return new Response("[]", {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }) as unknown as typeof fetch;

    const client = createOptcgClient({
      config: loadConfig(),
    });

    await client.getJson("/api/sets/filtered/", { foo: "bar" });
    assert.ok(capturedUrl.includes("foo=bar"));
  });
});
