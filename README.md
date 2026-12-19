# Trading Lab · React

A browser-only market dashboard built with React, TypeScript and Canvas. The UI is in Polish. This portfolio edition generates **synthetic data** for a fixed session ending 8 January 2025, 12:00 UTC. No exchange connection, model, login, account or order execution is included. The figures are illustrative and unsuitable for trading or backtesting.

## Try it locally

Use Node.js 24, npm 11 and Bun 1.4 (test runner). `npm ci` installs the exact published versions of Chat Maker and its shared Core from the npm registry. The demo pins both to `0.0.0-stream.13` rather than using a floating preview tag. No environment file or API key is needed.

```sh
npm ci
npm run typecheck
npm test
npm run build
npm run preview
```

Open the local address printed by Vite. For development, run `npm run dev`. The interactive chart uses a Worker when OffscreenCanvas is available and falls back to Canvas 2D on the main thread if needed. To serve the output from a static host, serve `dist/` at the origin root and rewrite page routes to `index.html`.

For desktop and mobile browser regression tests, run `npx playwright install chromium` and `npm run test:e2e` after building.

## Explore

- **Panel**: cycle through gainers, losers and volume in the market pulse.
- **Rynki**: press Ctrl/⌘ K and search for `ETH/USDC`. Open a pair and switch timeframes. Arrow keys move the cursor, +/− zoom, and **Linia** starts a two-point annotation.
- **Analityka**: compare changes and ranges; switch between one, three and seven days. The scanner's ranking always covers the last simulated 24 hours.
- **Czat**: try “Co to jest spread?”. A local glossary streams its answer in short chunks through Chat Maker. It is not AI. Leaving the view clears the conversation. User input is rendered as text, not Markdown.

## Implementation

This port keeps the same UI and simulator as the [Solid portfolio edition](https://github.com/adsqx/trading-lab-demo/pull/2). Shared TypeScript modules cover domain data, URL/history semantics, JSNQ selectors, chart geometry/renderer and the worker protocol. The React-specific surface lives in components, hooks and route views; no Solid runtime is included.

- [React Signal Store](https://github.com/adsqx/react-signal-store) tracks route, layout, search terms, pagination, chart state and chat input. Selectors stay scoped to the current catalog or analytics snapshot.
- [JSNQ](https://github.com/adsqx/jsnq) selects rows from a normalized catalog index, matches symbols and filters scanner, pulse and chart data. [Market queries](ui/market-queries.ts) cap traversal at one level and skip result paths. Ranking uses stable native comparators; the pulse maintains three leaders per category in one pass.
- [React Chat Maker](https://github.com/adsqx/react-chat-maker) and [Chat Maker Core](https://github.com/adsqx/chat-maker-core) load when the chat opens. [DemoChat](ui/DemoChat.tsx) uses the controller for incremental message updates and MessageField for formatting predefined answers.
- [The simulator](ui/simulator.ts) drives the scanner, ticker, depth and sparklines. A dedicated [chart worker](ui/candle-worker.ts) samples the same deterministic price curve and renders candles away from the main thread. Each interval samples the curve independently; OHLC extrema are estimates, not aggregated trades.

Layout preferences are saved in browser storage. The production build loads its fonts and code from the same origin. All interactions after loading run locally.

### Trwały układ przestrzeni roboczej

Rama, lewe menu, tytuł, panel kontekstu i rzeczywisty obszar przewijania są
montowane raz. React PageOutlet podmienia wyłącznie zawartość głównej kolumny.
Menu nie należy do przewijanego obszaru. Na szerokim ekranie prawa kolumna
pozostaje widoczna przy przewijaniu, a na wąskim dołącza do treści pod głównymi
widżetami. Na telefonie widok instrumentu zmienia stan tej samej ramy.

Jeden widżet podsumowania przyjmuje dane dla aktualnej trasy. Wybór instrumentu
w Analityce aktualizuje również podsumowanie, bez przebudowy panelu. Panel i
widok instrumentu używają tego samego komponentu wykresu świecowego. Wszystkie
notowania i odpowiedzi czatu w tym repozytorium pozostają lokalną symulacją.

Testy przeglądarkowe sprawdzają tożsamość węzłów DOM między trasami oraz
współrzędne bocznych paneli podczas przewijania kółkiem.


### React render boundaries

The router and persistent workspace share a stable store and action set. React Signal Store selectors are placed in the widgets that consume the value: the directory owns its search and page limit, the chart owns its interval and worker output, and Analytics' scanner, history and context observe separate fields. A selector may be re-evaluated by the store without committing a React component. This is equivalent at the widget boundary, not the same mechanism as Solid's direct signal updates or Angular's signal-driven OnPush views.

Run `npm run test:granularity` to build a separate production-mode bundle with test-only commit probes and run Chromium assertions. The normal build contains no probes. On the shared-shell baseline, searching the markets and changing the chart interval each committed the sidebar once; both now commit it zero times. Filtering the Analytics scanner no longer commits the history chart or summary. Switching instruments still changes the simulated price, depth, and chart without updating navigation. This React port uses deterministic simulated market data, not a live Binance order or quote stream.
