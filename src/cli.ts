#!/usr/bin/env node
/** pricehawk command line. Run `pricehawk help` for the list of commands. */
import { spawn } from "node:child_process";
import { createInterface } from "node:readline/promises";
import { runBrief } from "./agents/brief.js";
import { money } from "./agents/context.js";
import { cycle } from "./agents/planner.js";
import { runScout } from "./agents/scout.js";
import { hasClaudeCli, resolveMode } from "./brain.js";
import { DEFAULT_SETTINGS, hawkHome, loadSettings, saveSettings, type Settings } from "./config.js";
import { demoDbPath, seedDemo } from "./demo.js";
import { breakEvenPrice, computeMargin } from "./margin.js";
import { startServer } from "./server.js";
import { addStore, addWatch, makeContext, watchView } from "./services.js";
import { VERSION } from "./version.js";
import { api, claimLock, findRunningServer, listening } from "./instance.js";

const c = {
  dim: (s: string) => `\x1b[2m${s}\x1b[0m`,
  bold: (s: string) => `\x1b[1m${s}\x1b[0m`,
  amber: (s: string) => `\x1b[38;5;214m${s}\x1b[0m`,
  green: (s: string) => `\x1b[32m${s}\x1b[0m`,
  red: (s: string) => `\x1b[31m${s}\x1b[0m`,
};

const BANNER = `${c.amber("  ⟋⟍  pricehawk")} ${c.dim(`v${VERSION}`)}
${c.dim("  your e-commerce crew: spy · margin guard · scout")}`;

const HELP = `${BANNER}

${c.bold("Usage")}  pricehawk <command> [options]

${c.bold("Start here")}
  demo                         See Pricehawk with 3 weeks of sample data (no setup)
  setup                        Guided setup: your niche, competitors and products
  run                          Start the crew + dashboard (http://localhost:5555)

${c.bold("Competitors")}
  add-store <url> [--name N]   Watch a competitor store (Shopify works out of the box)
  stores                       List watched stores

${c.bold("Margins")}
  watch [supplier-url] --sell <price> [--cost N] [--shipping N] [--ad N] [--name N] [--min-margin N]
                               Guard the margin of a product you sell or plan to sell
  watchlist                    Show margins for every watched product
  margin --sell N --cost N [--shipping N] [--fee-pct N] [--fee-fixed N] [--ad N]
                               Quick margin calculator

${c.bold("Agents")}
  check                        Run every agent once now
  scout                        Look for products worth selling
  brief                        Summarise what changed
  dashboard                    Open the dashboard without running agents

${c.bold("Other")}
  config [key=value ...]       Show or change settings
  doctor                       Check that everything is ready
  help                         This screen

Data lives in ${c.dim(hawkHome())} (override with PRICEHAWK_HOME).`;

type Flags = Record<string, string | boolean>;

function parse(argv: string[]): { cmd: string; args: string[]; flags: Flags } {
  const [cmd = "help", ...rest] = argv;
  const args: string[] = [];
  const flags: Flags = {};
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (a.startsWith("--")) {
      const [k, v] = a.slice(2).split("=", 2);
      if (v !== undefined) flags[k] = v;
      else if (rest[i + 1] && !rest[i + 1].startsWith("--")) flags[k] = rest[++i];
      else flags[k] = true;
    } else args.push(a);
  }
  return { cmd, args, flags };
}

const num = (v: string | boolean | undefined): number | undefined =>
  v === undefined || typeof v === "boolean" ? undefined : Number(String(v).replace(",", "."));

function openBrowser(url: string) {
  const cmd = process.platform === "darwin" ? "open" : process.platform === "win32" ? "cmd" : "xdg-open";
  const args = process.platform === "win32" ? ["/c", "start", "", url] : [url];
  try {
    spawn(cmd, args, { stdio: "ignore", detached: true }).unref();
  } catch {
    /* no browser available; the URL is printed anyway */
  }
}

async function main() {
  const { cmd, args, flags } = parse(process.argv.slice(2));
  const settings = loadSettings();
  const port = num(flags.port) ?? settings.port;

  switch (cmd) {
    case "demo": {
      console.log(BANNER + "\n");
      console.log("Generating 3 weeks of activity from 3 fictional pet stores…");
      await seedDemo();
      const ctx = makeContext({ dbPath: demoDbPath(), settings: { ...settings, niche: "pet accessories (dogs and cats)", brain: "off" } });
      let demoPort = port;
      for (;;) {
        try {
          await listening(startServer(ctx, { port: demoPort, demo: true }), demoPort);
          break;
        } catch (e) {
          if (demoPort - port >= 10) throw e;
          demoPort++;
        }
      }
      const url = `http://localhost:${demoPort}`;
      console.log(`\n${c.green("✓")} Demo dashboard: ${c.bold(url)}  ${c.dim("(Ctrl+C to stop)")}`);
      console.log(c.dim("  When you're ready for real data: npx pricehawk setup"));
      if (!flags["no-open"]) openBrowser(url);
      return;
    }

    case "setup":
      return setup(settings);

    case "add-store": {
      if (!args[0]) throw new Error("Usage: pricehawk add-store <url> [--name N] [--own]");
      const live = await findRunningServer();
      const body = { url: args[0], name: flags.name as string | undefined, kind: flags.own ? "own" : "competitor" } as const;
      const s = live ? await api(live.url, "/api/stores", body) : await addStore(makeContext({ settings }), body.url, body.name, body.kind);
      console.log(`${c.green("✓")} Watching ${c.bold(s.name)} (${s.platform}) ${c.dim(s.url)}`);
      console.log(c.dim("  The first check saves a baseline; changes are reported from the next one."));
      return;
    }

    case "stores": {
      const ctx = makeContext({ settings });
      const stores = ctx.db.stores();
      if (!stores.length) return console.log("No stores yet. Add one with: pricehawk add-store <url>");
      for (const s of stores) {
        const st = ctx.db.storeStats(s.id);
        console.log(`${c.bold(s.name.padEnd(24))} ${String(st.productCount).padStart(5)} products  avg ${money(st.avgPrice, s.currency || "USD").padStart(9)}  ${c.dim(s.lastChecked ? `checked ${s.lastChecked}` : "not checked yet")}${s.lastError ? c.red(`  ${s.lastError}`) : ""}`);
      }
      return;
    }

    case "watch": {
      const sell = num(flags.sell);
      if (sell == null) throw new Error("Usage: pricehawk watch [supplier-url] --sell <price> [--cost N] [--shipping N] [--ad N]");
      const input = {
        supplierUrl: args[0] ?? null,
        supplierCost: num(flags.cost) ?? null,
        sellPrice: sell,
        shippingCost: num(flags.shipping),
        adCost: num(flags.ad),
        feePct: num(flags["fee-pct"]),
        feeFixed: num(flags["fee-fixed"]),
        minMarginPct: num(flags["min-margin"]),
        name: flags.name as string | undefined,
      };
      const live = await findRunningServer();
      let w;
      if (live) {
        const created = await api(live.url, "/api/watch", input);
        w = (await api<any[]>(live.url, "/api/watch")).find((x) => x.id === created.id) ?? created;
      } else {
        const ctx = makeContext({ settings });
        w = watchView(ctx.db, await addWatch(ctx, input));
      }
      const v = w;
      console.log(`${c.green("✓")} Guarding ${c.bold(w.name)}: cost ${money(w.supplierCost, w.currency)}, sell ${money(w.sellPrice, w.currency)}, margin ${marginColor(v.margin.marginPct, w.minMarginPct)}`);
      return;
    }

    case "watchlist": {
      const ctx = makeContext({ settings });
      const list = ctx.db.watchlist().map((w) => watchView(ctx.db, w));
      if (!list.length) return console.log("Nothing on the watchlist. Add a product with: pricehawk watch <supplier-url> --sell <price>");
      for (const w of list) {
        console.log(`${c.bold(w.name.slice(0, 34).padEnd(34))} cost ${money(w.supplierCost, w.currency).padStart(8)}  sell ${money(w.sellPrice, w.currency).padStart(8)}  profit ${money(w.margin.profit, w.currency).padStart(8)}  ${marginColor(w.margin.marginPct, w.minMarginPct)}${w.supplierAvailable ? "" : c.red("  supplier out of stock")}`);
      }
      return;
    }

    case "margin": {
      const sell = num(flags.sell);
      const cost = num(flags.cost);
      if (sell == null || cost == null) throw new Error("Usage: pricehawk margin --sell N --cost N [--shipping N] [--fee-pct N] [--fee-fixed N] [--ad N]");
      const input = {
        supplierCost: cost,
        shippingCost: num(flags.shipping) ?? 0,
        feePct: num(flags["fee-pct"]) ?? settings.feePct,
        feeFixed: num(flags["fee-fixed"]) ?? settings.feeFixed,
        adCost: num(flags.ad) ?? settings.adCost,
      };
      const m = computeMargin({ sellPrice: sell, ...input });
      const cur = settings.currency;
      console.log(`Revenue      ${money(m.revenue, cur)}\nLanded cost  ${money(m.landedCost, cur)}\nFees         ${money(m.fees, cur)}\nAds          ${money(input.adCost, cur)}\n${c.bold("Profit       " + money(m.profit, cur))}  (${marginColor(m.marginPct, settings.minMarginPct)})`);
      console.log(c.dim(`Price for ${settings.minMarginPct}% margin: ${money(breakEvenPrice({ ...input, targetMarginPct: settings.minMarginPct }), cur)}`));
      return;
    }

    case "check": {
      const live = await findRunningServer();
      if (live) {
        console.log(`Pricehawk is already running at ${live.url}. Asking it to check everything now…`);
        const r = await api(live.url, "/api/run", {});
        if (!r.ok && r.message !== "Already running") throw new Error(r.message);
        for (;;) {
          await new Promise((res) => setTimeout(res, 2000));
          const o = await api(live.url, "/api/overview");
          if (!o.running) break;
        }
        console.log(`${c.green("✓")} Done. See what changed at ${c.bold(live.url)}`);
        return;
      }
      const ctx = makeContext({ settings });
      console.log(`${BANNER}\n${c.dim(`brain: ${ctx.brain.describe()}`)}\n`);
      const n = await cycle(ctx, true);
      if (!n) console.log("Nothing to do yet. Add a competitor (add-store) or a product (watch) first.");
      return;
    }

    case "scout": {
      await refuseIfRunning("scout");
      const ctx = makeContext({ settings });
      const r = await runScout(ctx);
      ctx.db.logRun("scout", "scout_products()", r.summary);
      console.log(r.summary);
      for (const e of ctx.db.events({ types: ["opportunity"], limit: r.events })) {
        console.log(`\n${c.amber("◆")} ${c.bold(e.title)}\n  ${e.detail.why}\n  ${c.dim("→ " + e.detail.action)}`);
      }
      return;
    }

    case "brief": {
      await refuseIfRunning("brief");
      const ctx = makeContext({ settings });
      const r = await runBrief(ctx);
      ctx.db.logRun("brief", "write_brief()", r.summary);
      const b = ctx.db.events({ types: ["brief"], limit: 1 })[0];
      console.log(r.events && b ? String(b.detail.markdown) : r.summary);
      return;
    }

    case "run":
    case "dashboard": {
      const live = await findRunningServer();
      if (live) {
        console.log(`${BANNER}\n\n${c.green("✓")} Pricehawk is already running: ${c.bold(live.url)}`);
        console.log(c.dim("  Opening it. To restart, close the other Pricehawk window first."));
        if (!flags["no-open"]) openBrowser(live.url);
        return;
      }
      const logs: string[] = [];
      const log = (s: string) => {
        const line = `${new Date().toLocaleTimeString()}  ${s}`;
        logs.push(line);
        console.log(line);
      };
      const ctx = makeContext({ settings, log });
      await listening(startServer(ctx, { port, logs }), port);
      claimLock(port);
      const url = `http://localhost:${port}`;
      console.log(`${BANNER}\n\n${c.green("✓")} Pricehawk is online: ${c.bold(url)}`);
      console.log(c.dim(`  brain: ${ctx.brain.describe()} · data: ${hawkHome()}`));
      if (!flags["no-open"]) openBrowser(url);
      if (cmd === "dashboard") return;
      const tick = async () => {
        try {
          await cycle(ctx);
        } catch (e) {
          log(`✗ ${e instanceof Error ? e.message : e}`);
        }
      };
      await tick();
      setInterval(tick, 60_000);
      return;
    }

    case "config": {
      if (!args.length) {
        console.log(JSON.stringify(settings, null, 2));
        return;
      }
      for (const pair of args) {
        const [k, v] = pair.split("=", 2);
        if (!(k in DEFAULT_SETTINGS)) throw new Error(`Unknown setting: ${k}`);
        const def = (DEFAULT_SETTINGS as any)[k];
        if (v === undefined) throw new Error(`Use key=value, e.g. ${k}=${def}`);
        if (typeof def === "number") {
          const n = Number(String(v).replace(",", "."));
          if (!Number.isFinite(n) || n < 0) throw new Error(`${k} must be a positive number`);
          (settings as any)[k] = n;
        } else if (k === "brain" && !["auto", "claude-code", "api", "off"].includes(v)) {
          throw new Error("brain must be one of: auto, claude-code, api, off");
        } else {
          (settings as any)[k] = v;
        }
      }
      console.log(`${c.green("✓")} Saved ${saveSettings(settings)}`);
      if (await findRunningServer()) console.log(c.amber("  Pricehawk is running: restart it to use the new settings."));
      return;
    }

    case "doctor": {
      const major = Number(process.versions.node.split(".")[0]);
      const ok = (b: boolean) => (b ? c.green("✓") : c.red("✗"));
      console.log(BANNER + "\n");
      console.log(`${ok(major >= 18)} Node ${process.versions.node}`);
      const cli = hasClaudeCli();
      console.log(`${ok(cli)} Claude Code CLI ${cli ? "found (uses your Claude plan)" : "not found: install it from https://claude.com/claude-code"}`);
      console.log(`${ok(!!process.env.ANTHROPIC_API_KEY || cli)} Brain: ${resolveMode(settings)}`);
      console.log(`${ok(true)} Data folder: ${hawkHome()}`);
      const ctx = makeContext({ settings });
      console.log(`${ok(ctx.db.stores().length > 0)} ${ctx.db.stores().length} competitor store(s), ${ctx.db.watchlist().length} watched product(s)`);
      return;
    }

    case "version":
    case "--version":
    case "-v":
      console.log(VERSION);
      return;

    default:
      console.log(HELP);
  }
}

async function refuseIfRunning(cmd: string) {
  const live = await findRunningServer();
  if (live) {
    throw new Error(`Pricehawk is running at ${live.url}. Use "Check now" there (or \`pricehawk check\`) instead of \`pricehawk ${cmd}\` while it runs.`);
  }
}

function marginColor(pct: number, floor: number): string {
  const s = `${pct}% margin`;
  return pct < 0 ? c.red(s) : pct < floor ? c.amber(s) : c.green(s);
}

async function setup(settings: Settings) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const ask = async (q: string, def = "") => (await rl.question(`${q}${def ? c.dim(` (${def})`) : ""}: `)).trim() || def;
  console.log(`${BANNER}\n\nLet's set up your crew. Press Enter to accept the default.\n`);
  settings.niche = await ask("What do you sell, or want to sell?", settings.niche || "e.g. pet accessories");
  settings.currency = (await ask("Currency", settings.currency)).toUpperCase();
  settings.language = await ask("Language for briefs (en, es, pt, fr…)", settings.language);
  settings.minMarginPct = Number(await ask("Minimum margin you accept, %", String(settings.minMarginPct)));
  settings.feePct = Number(await ask("Payment/marketplace fee, %", String(settings.feePct)));
  saveSettings(settings);

  const ctx = makeContext({ settings });
  console.log(`\n${c.bold("Competitors")} ${c.dim("(store URLs, one per line, empty line to finish)")}`);
  for (;;) {
    const url = await ask("  store URL");
    if (!url) break;
    try {
      const s = await addStore(ctx, url);
      console.log(`  ${c.green("✓")} ${s.name} (${s.platform})`);
    } catch (e) {
      console.log(`  ${c.red("✗")} ${e instanceof Error ? e.message : e}`);
    }
  }
  console.log(`\n${c.bold("Products to guard")} ${c.dim("(supplier URL + your sell price; empty line to finish)")}`);
  for (;;) {
    const url = await ask("  supplier URL (or product name)");
    if (!url) break;
    const sell = Number(await ask("  your sell price"));
    const isUrl = /^https?:\/\//.test(url) || url.includes(".");
    let cost: number | undefined;
    if (!isUrl) cost = Number(await ask("  supplier cost"));
    const shipping = Number(await ask("  shipping cost per unit", "0"));
    try {
      const w = await addWatch(ctx, { supplierUrl: isUrl ? url : null, name: isUrl ? undefined : url, supplierCost: cost, sellPrice: sell, shippingCost: shipping });
      console.log(`  ${c.green("✓")} ${w.name}: margin ${watchView(ctx.db, w).margin.marginPct}%`);
    } catch (e) {
      console.log(`  ${c.red("✗")} ${e instanceof Error ? e.message : e}`);
    }
  }
  rl.close();
  console.log(`\n${c.green("✓")} Done. Start the crew with: ${c.bold("npx pricehawk run")}`);
}

main().catch((e) => {
  console.error(c.red(`✗ ${e instanceof Error ? e.message : e}`));
  process.exit(1);
});
