import { mkdtempSync } from "node:fs";
import type { Server } from "node:http";
import { request } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Brain } from "../src/brain.js";
import { DEFAULT_SETTINGS } from "../src/config.js";
import { Db } from "../src/db.js";
import { Fetcher } from "../src/http.js";
import { listening } from "../src/instance.js";
import { startServer } from "../src/server.js";

const PORT = 5691;
let server: Server;

beforeAll(async () => {
  const settings = { ...DEFAULT_SETTINGS, brain: "off" as const };
  const db = new Db(join(mkdtempSync(join(tmpdir(), "hawk-srv-")), "db.json"));
  server = startServer({ db, settings, fetcher: new Fetcher(0), brain: new Brain(settings, "off"), log: () => {} }, { port: PORT });
  await listening(server, PORT);
});
afterAll(() => server.close());

function call(method: string, path: string, headers: Record<string, string>, body?: string): Promise<number> {
  return new Promise((resolve, reject) => {
    const req = request({ host: "127.0.0.1", port: PORT, method, path, headers }, (res) => {
      res.resume();
      resolve(res.statusCode ?? 0);
    });
    req.on("error", reject);
    req.end(body);
  });
}

describe("local dashboard server", () => {
  it("answers on localhost", async () => {
    expect(await call("GET", "/api/overview", { host: `localhost:${PORT}` })).toBe(200);
  });

  it("refuses requests addressed to another host name (DNS rebinding)", async () => {
    expect(await call("GET", "/api/overview", { host: "evil.example" })).toBe(403);
  });

  it("refuses changes that are not JSON requests (cross-site forms)", async () => {
    expect(await call("POST", "/api/run", { host: `localhost:${PORT}`, "content-type": "text/plain" }, "{}")).toBe(415);
  });

  it("explains a port that is already taken", async () => {
    const second = startServer({ db: new Db(join(mkdtempSync(join(tmpdir(), "hawk-srv2-")), "db.json")), settings: DEFAULT_SETTINGS, fetcher: new Fetcher(0), brain: new Brain(DEFAULT_SETTINGS, "off"), log: () => {} }, { port: PORT });
    await expect(listening(second, PORT)).rejects.toThrow(/already in use/);
  });
});
