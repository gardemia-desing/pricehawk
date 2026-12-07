import type { Brain } from "../brain.js";
import type { Settings } from "../config.js";
import type { Db } from "../db.js";
import type { Fetcher } from "../http.js";

export interface AgentContext {
  db: Db;
  settings: Settings;
  fetcher: Fetcher;
  brain: Brain;
  log: (line: string) => void;
}

export interface AgentResult {
  summary: string;
  events: number;
}

export const money = (n: number | null | undefined, currency = "USD") =>
  n == null ? "—" : new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 2 }).format(n);

export const LANGUAGE_NAMES: Record<string, string> = {
  en: "English",
  es: "Spanish",
  pt: "Portuguese",
  fr: "French",
  de: "German",
  it: "Italian",
};

/** What the seller actually sells, so agents don't treat competitor products as theirs. */
export function sellerContext(ctx: Pick<AgentContext, "db" | "settings">): string {
  const own = ctx.db.watchlist().map((w) => w.name);
  return [
    `Seller's niche: ${ctx.settings.niche || "not specified (general store)"}. Currency: ${ctx.settings.currency}.`,
    own.length
      ? `Products the seller sells or plans to sell: ${own.join("; ")}. Competitor products are NOT the seller's products unless they clearly match one of these.`
      : "The seller has not listed their own products yet. Do not assume they sell any competitor product.",
  ].join("\n");
}
