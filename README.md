<p align="center">
  <img src="assets/logo.svg" alt="pricehawk" width="360">
</p>

<p align="center">
  <b>An open-source AI crew for e-commerce sellers.</b><br>
  It watches your competitors, guards your margins against supplier price changes and scouts products worth selling.<br>
  It runs on your machine, on the Claude plan you already pay for.
</p>

<p align="center">
  <a href="https://github.com/st9ven/pricehawk/actions"><img src="https://github.com/st9ven/pricehawk/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://www.npmjs.com/package/pricehawk"><img src="https://img.shields.io/npm/v/pricehawk?color=1C2430" alt="npm"></a>
  <img src="https://img.shields.io/badge/license-MIT-1C2430" alt="MIT">
  <img src="https://img.shields.io/badge/runs%20on-Claude%20Code-F2B705" alt="Runs on Claude Code">
  <img src="https://img.shields.io/badge/node-%3E%3D18-1C2430" alt="Node 18+">
  <a href="README.es.md"><img src="https://img.shields.io/badge/lee%20en-español-F2B705" alt="Español"></a>
</p>

<p align="center">
  <img src="assets/tour.gif" alt="A tour of the Pricehawk dashboard: today's brief, competitor catalogs and margins" width="900">
  <br>
  <sub>Real data: four public Shopify stores (1,993 products) watched for two days in December 2026.</sub>
</p>

---

Selling online means checking a dozen tabs every morning. Did a competitor cut prices? Did my AliExpress supplier quietly raise the cost? Is that product still worth selling after shipping, fees and ads? What is everyone else suddenly selling?

**Pricehawk does those checks for you.** A small crew of agents runs on a schedule, notices what changed and writes you a short brief with the one thing to fix first. You stay in control: it never changes your store or buys anything.

```bash
npx pricehawk demo
```

That opens the dashboard with three weeks of activity from three fictional stores. No store, API key or setup needed.

## The crew

| | Agent | What it does |
|---|---|---|
| 🕵️ | **Spy** | Downloads competitor catalogs and reports new launches, price cuts and rises, sell-outs, restocks, removed products and fake "was $69" discounts. |
| 🛡️ | **Margin Guard** | Re-reads your supplier's price and stock, recalculates your real profit after shipping, payment fees and ad spend, and tells you the price you need when a margin drops below your floor. |
| 🔭 | **Scout** | Finds products your competitors are proving out: sold by several stores, selling out, restocking, getting more expensive. With Claude, it also judges fit with your niche and suggests a price point and a next step. |
| 📰 | **Brief** | Turns everything into a short note that leads with the most expensive problem. |
| 🦅 | **Planner** | Decides the next move each minute: which store is stale, which supplier to recheck, when to scout, when to write. |

<p align="center">
  <img src="assets/dashboard-today.png" alt="Today's brief: Satechi cut a keyboard from $119.99 to $95.99, with sell-outs at Mous and Spigen" width="900">
</p>

### What it caught in its first two days

Watching Satechi, Spigen, ESR and Mous (1,993 products), Pricehawk reported:

- **Price rises:** Satechi raised a Qi2 charging stand from $90.99 to $129.99 (+43%) and a 240W desktop charger from $119.99 to $149.99 (+25%).
- **Price cuts:** three Satechi products dropped 20 to 25%, including a keyboard from $119.99 to $95.99.
- **Sell-outs and restocks** at Spigen, Satechi and Mous, with short inventory flickers filtered out.
- **Opportunities** the Scout found, each with a target price and a next step.

<p align="center">
  <img src="assets/dashboard-margins.png" alt="Margins: supplier cost, your price, profit and margin against your minimum" width="900">
</p>

## No store yet? Even better

Most people who want to start selling online never get past "what should I sell, and would it even make money?" Pricehawk answers both without a store:

- Watch the stores you'd compete with. The **Scout** shows what is selling for them.
- Paste a supplier link with the price you'd charge: `pricehawk watch <aliexpress-link> --sell 29.99 --shipping 3 --ad 6`. **Margin Guard** tells you the real margin, and keeps checking it.

## How it thinks: your Claude plan, no extra bill

Pricehawk is a normal program on your computer that does the collecting (catalogs, prices, stock, history). When it needs judgement, it asks Claude:

```
your computer
├── pricehawk (Node)      collects data, stores history, runs the schedule, serves the dashboard
│     └── claude -p       Claude Code, signed in with your Pro/Max plan: judges and writes
└── localhost:5555        your dashboard (bound to 127.0.0.1, nothing leaves your machine)
```

| Brain | When it's used | Cost |
|---|---|---|
| **Claude Code** | If `claude` is installed and signed in (default) | Included in your Claude plan |
| **Anthropic API** | If `ANTHROPIC_API_KEY` is set and Claude Code isn't installed | Pay per use |
| **Off** | Neither available, or `pricehawk config brain=off` | Free. Everything works with rule-based ranking and plain briefs |

Each person runs Pricehawk with their own account. It is not a hosted service.

## Get started

**Windows** (PowerShell):
```powershell
irm https://raw.githubusercontent.com/st9ven/pricehawk/master/install.ps1 | iex
```

**macOS / Linux**:
```bash
curl -fsSL https://raw.githubusercontent.com/st9ven/pricehawk/master/install.sh | bash
```

The installer checks for Node.js 18+ (and offers to install it), then opens a setup page in your browser: your niche, your competitors, the products to guard. On Windows it also adds a desktop shortcut. Read the scripts first if you like: [install.ps1](install.ps1), [install.sh](install.sh).

**Already have Node?** Skip the installer:

```bash
npx pricehawk demo   # sample data, no setup
npx pricehawk run    # your crew + dashboard at http://localhost:5555
```

**Prefer the terminal, or Claude Code?** `npx pricehawk setup` runs a guided setup in the terminal. Or clone the repo, open `claude` inside it and say **"set up Pricehawk for me"**.

### Commands

```text
pricehawk demo                         Sample data, no setup
pricehawk setup                        Guided setup
pricehawk run                          Crew + dashboard at http://localhost:5555
pricehawk add-store <url>              Watch a competitor (Shopify works out of the box)
pricehawk watch [supplier-url] --sell <price> [--cost N] [--shipping N] [--ad N]
pricehawk watchlist                    Margins for every guarded product
pricehawk margin --sell 29.99 --cost 7.5 --shipping 3 --ad 6
pricehawk check | scout | brief        Run agents once
pricehawk config niche="pet accessories" language=es minMarginPct=30
pricehawk doctor                       Check that everything is ready
```

## What it can read

| Source | Used for | Status |
|---|---|---|
| **Shopify** stores | Full competitor catalogs and single products | ✅ Stable |
| **Any store with schema.org data** (WooCommerce, BigCommerce, Wix, Squarespace, Magento, PrestaShop, Tiendanube…) | Single product prices and stock | ✅ Stable |
| **AliExpress** | Supplier prices and stock | 🧪 Experimental: may hit captchas |
| **Amazon** | Product prices | 🧪 Experimental: Amazon blocks scrapers |

Pricehawk is deliberately polite: it waits between requests to the same site, backs off on errors and only reads public pages. Use it for occasional checks, not to hammer anyone's servers, and respect each site's terms.

**Your marketplace isn't here?** Adding one is usually one small file. See [docs/ADAPTERS.md](docs/ADAPTERS.md). Mercado Libre, Temu, Etsy, eBay, Shopee, Walmart, Alibaba, CJ Dropshipping and WooCommerce catalogs are all open for contributors.

<p align="center">
  <img src="assets/dashboard-competitors.png" alt="Competitors: every product in a watched store with its price, trend and stock" width="900">
</p>

## Privacy

Everything lives in `~/.pricehawk` as plain JSON you can open, back up or delete. The dashboard only listens on `127.0.0.1`. The only things sent to Claude are the product titles, prices and events the Scout and Brief need to reason about.

## Roadmap

- [ ] Adapters: Mercado Libre, Temu, Etsy, eBay, Shopee, WooCommerce catalogs, CJ Dropshipping
- [ ] Alerts by email, Telegram, Slack and WhatsApp
- [ ] Connect your own Shopify store (read-only) to import products and prices automatically
- [ ] Suggested repricing that you approve with one click
- [ ] Review Miner: competitor complaints turned into product and ad angles
- [ ] Listing writer: supplier descriptions turned into product pages, in any language
- [ ] Currency conversion between suppliers and stores

Want one of these? Open an issue or pick one up. Issues labelled `good first issue` are a gentle start.

## Contributing

Pricehawk is built to be easy to extend: adapters are small, agents are plain functions and the dashboard is one HTML file. Read [CONTRIBUTING.md](CONTRIBUTING.md) to get going in five minutes.

```bash
git clone https://github.com/st9ven/pricehawk && cd pricehawk
npm install
npm test
npm run demo
```

## License

MIT. Built with [Claude Code](https://claude.com/claude-code).
