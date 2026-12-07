/**
 * One Pricehawk at a time.
 *
 * All data lives in one JSON file, so two Pricehawk processes writing at once
 * would overwrite each other. The running dashboard (`run` / `dashboard`) owns
 * the data: it writes a small lock file with its port, and other commands
 * (`check`, `add-store`, `watch`, …) hand their work to it over the local API.
 */
import { existsSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import type { Server } from "node:http";
import { join } from "node:path";
import { hawkHome } from "./config.js";

const lockFile = () => join(hawkHome(), "server.json");

export interface RunningServer {
  url: string;
  pid: number;
}

/** The Pricehawk dashboard that is already running for this data folder, if any. */
export async function findRunningServer(): Promise<RunningServer | null> {
  if (!existsSync(lockFile())) return null;
  try {
    const { port, pid } = JSON.parse(readFileSync(lockFile(), "utf8"));
    const url = `http://localhost:${port}`;
    const res = await fetch(`http://127.0.0.1:${port}/api/overview`, { signal: AbortSignal.timeout(1500) });
    const body: any = await res.json();
    if (res.ok && body && body.demo === false) return { url, pid };
  } catch {
    /* stale lock: the process is gone */
  }
  return null;
}

export function claimLock(port: number): void {
  writeFileSync(lockFile(), JSON.stringify({ port, pid: process.pid }));
  const release = () => {
    try {
      const { pid } = JSON.parse(readFileSync(lockFile(), "utf8"));
      if (pid === process.pid) unlinkSync(lockFile());
    } catch {
      /* already gone */
    }
  };
  process.on("exit", release);
  for (const sig of ["SIGINT", "SIGTERM", "SIGHUP"] as const) {
    process.on(sig, () => {
      release();
      process.exit(0);
    });
  }
}

/** Resolve once the server is listening; reject with a clear message if the port is taken. */
export function listening(server: Server, port: number): Promise<void> {
  return new Promise((resolve, reject) => {
    server.once("listening", () => resolve());
    server.once("error", (e: NodeJS.ErrnoException) => {
      if (e.code === "EADDRINUSE") {
        reject(
          new Error(
            `Port ${port} is already in use by another program. Start Pricehawk on another port with --port ${port + 1}.`,
          ),
        );
      } else reject(e);
    });
  });
}

export async function api<T = any>(base: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${base}${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data: any = await res.json();
  if (!res.ok) throw new Error(data?.error ?? `Request failed (${res.status})`);
  return data as T;
}
