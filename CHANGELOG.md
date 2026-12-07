# Changelog

All notable changes to Pricehawk are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Changed
- The brief written without AI is now available in Spanish, and each kind of problem gets its own next step (a competitor's price cut asks you to compare prices instead of "fix it").

### Docs
- README shows real data from four public Shopify stores, a dashboard tour and what Pricehawk caught in its first two days.

## [0.1.3] - 2026-12-06

### Security
- Claude runs with no tools and no MCP servers when Pricehawk asks it something, and outside any project folder. Text from competitor stores can't make it read files, run commands or use your connected apps.
- The local dashboard only answers requests addressed to localhost and only accepts JSON for changes, so other websites can't drive it.
- Product images are only shown from http(s) links.

### Changed
- A competitor product that sells out and comes back within 6 hours is treated as a stock flicker: the sell-out is withdrawn and no restock is announced.
- Scout and Brief know which products you sell, so they no longer treat competitor products as yours. Opportunity titles are written in your language.
- The dashboard updates live while a check runs and says when it finishes.
- The setup page shows what Pricehawk is already watching when you open it later.

### Fixed
- Add-store and add-product forms fit on phones.
- A store whose first check failed no longer reports its whole catalog as "new products" on the next one.
- If most of a store's catalog disappears at once (a store or API hiccup), Pricehawk keeps the products instead of reporting hundreds of removals.
- The Scout stays fast with tens of thousands of products.
- `pricehawk config` rejects invalid values instead of saving them.

## [0.1.2] - 2026-12-06

### Changed
- Only one Pricehawk runs per data folder. Starting it again opens the one already running, and `check`, `add-store`, `watch` hand their work to it, so two windows can no longer overwrite each other's data.
- `demo` picks the next free port when 5555 is taken.

### Fixed
- A clear message when the dashboard port is used by another program.
- Dashboard works on phones and narrow windows: tables scroll sideways, the header no longer overflows and secondary columns hide.
- The setup page says "Your setup" once you have stores or products.

## [0.1.1] - 2026-12-06

### Added
- First-run setup in the dashboard: niche, competitors, products and Claude status in four steps, plus a Setup button for later changes.
- One-line installers for Windows (`install.ps1`, adds a desktop shortcut) and macOS/Linux (`install.sh`).

### Changed
- Scout groups products more strictly: every match must be close and in a similar price band, so $9 adapters and $179 docks are no longer one opportunity.
- Shopify product types like `Hubs ## Adapters` are shown as `Hubs & Adapters`.
- Store detection fails fast on unreachable addresses.

### Fixed
- Stock labels no longer wrap onto two lines.
- A real price cut shown with a crossed-out price was wrongly flagged as a fake discount.
- The Scout no longer announces the same product group twice in a week when Claude words it differently.
- The crew log shows the newest runs first.
- No more `DEP0190` deprecation warning on Windows with Node 24 when calling Claude Code.

## [0.1.0] - 2026-12-05

### Added
- The crew: Spy (competitor catalogs), Margin Guard (supplier cost and real margin), Scout (products competitors are proving out), Brief (daily note) and Planner (scheduling).
- Brain on your Claude plan through Claude Code, with Anthropic API and rule-based fallbacks.
- Local dashboard at `http://localhost:5555` and demo mode with sample data.
- Adapters: Shopify, any store with schema.org product data, AliExpress (experimental), Amazon (experimental).
- CLI: `demo`, `setup`, `run`, `add-store`, `watch`, `watchlist`, `margin`, `check`, `scout`, `brief`, `config`, `doctor`.

[Unreleased]: https://github.com/st9ven/pricehawk/compare/v0.1.3...HEAD
[0.1.3]: https://github.com/st9ven/pricehawk/compare/v0.1.2...v0.1.3
[0.1.2]: https://github.com/st9ven/pricehawk/compare/v0.1.1...v0.1.2
[0.1.1]: https://github.com/st9ven/pricehawk/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/st9ven/pricehawk/releases/tag/v0.1.0
