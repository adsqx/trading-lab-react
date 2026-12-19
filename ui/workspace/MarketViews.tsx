import { Fragment, memo } from "react";
import { useStoreSelector } from "@adsq/react-signal-store";
import { itemKey } from "../react/item-key";

import { MarketChart } from "../ChartControls";
import { MarketTools, MarketMore, MarketListing } from "../MarketListing";
import { catalog, marketSnapshot, quotes, traces } from "../simulator";
import { marketPath } from "../market-route";
import { format as f, tone } from "../model";
import type { WorkspaceRouter } from "../routing/router";
import { selectSheet, selectSymbol, selectTheme, useWorkspaceField, type WorkspaceModel } from "./model";
import { bySymbol } from "../market-queries";

export function MarketDirectory(props: {
  model: WorkspaceModel;
  router: WorkspaceRouter;
  expanded: boolean;
}) {
  const { model } = props;
  const query = useWorkspaceField(model, "search");
  const limit = useWorkspaceField(model, "limit");
  const rows = model.matches(query);
  const { href, open } = props.router;
  return (
    <section
      className={props.expanded ? "markets-directory-panel workspace-route-flow" : undefined}
      aria-label="Rynki w symulatorze"
    >
      <div className="markets-menu markets-full public-market-list">
        <MarketTools
          id="public-market-search"
          query={query}
          count={rows.length}
          total={catalog.length}
          onQuery={model.search}
        />
        <ul className="markets-list" aria-label="Instrumenty w symulatorze">
          {rows.slice(0, limit)?.map((
          item, index) => <Fragment key={itemKey(item, index)}>
            <li className="public-market-row">
                <a
                className="directory-link"
                href={href(marketPath(item.symbol))}
                onClick={(e) => open(e, marketPath(item.symbol))}
              >
                  <MarketListing
                  item={item}
                  quote={quotes.get(item.symbol)}
                  samples={traces.get(item.symbol)}
                />
                </a>
              </li></Fragment>)}


        </ul>
        {!rows.length ?
        <p role="status" className="markets-note">
            Nie znaleziono pasujących instrumentów.
          </p> : null}

        {rows.length > limit ?
        <MarketMore showMore={model.showMore} /> : null}

      </div>
    </section>);

}

function ConnectedMarketChart({model}: {model: WorkspaceModel}) {
  const symbol = useStoreSelector(model.store, selectSymbol);
  const tall = useStoreSelector(model.store, selectSheet);
  const theme = useStoreSelector(model.store, selectTheme);
  const interval = useWorkspaceField(model, "interval");
  return <MarketChart symbol={symbol} interval={interval} onInterval={model.setInterval} tall={tall} theme={theme} />;
}

export const MarketPanel = memo(function MarketPanel({model}: {model: WorkspaceModel}) {
  const symbol = useStoreSelector(model.store, selectSymbol);
  const quote = marketSnapshot(symbol);
  const instrument = bySymbol(catalog,symbol);
  return (
    <>
      <section className="card graph public-demo-graph" aria-label="Wykres rynku">
        <header className="card-head">
          <b>{symbol}</b>
          <span role="status">Cena: symulacja</span>
        </header>
        <div className="price">
          <strong>{f(quote.lastPrice, 10)}</strong>
          <small>{instrument?.quoteAsset}</small>
          <span className={tone(quote.priceChangePercent)}>
            {quote.priceChangePercent == null ? "—" : f(quote.priceChangePercent) + "%"}
          </span>
          <small className="mobile-quote-state" role="status">
            symulacja
          </small>
        </div>
        <ConnectedMarketChart model={model} />
        <div className="market-strip">
          <span>
            24H MAX <b>{f(quote.highPrice)}</b>
          </span>
          <span>
            24H MIN <b>{f(quote.lowPrice)}</b>
          </span>
          <span>
            OBRÓT 24H <b>{f(quote.quoteVolume, 0)}</b>
          </span>
        </div>
      </section>
    </>);
});

export const MarketDepth = memo(function MarketDepth({ quote }: { quote: ReturnType<typeof marketSnapshot> }) {
  return <section className="card public-depth">
        <header className="card-head">
          <b>Arkusz zleceń</b>
          <span>Top 5 · symulacja</span>
        </header>
        <div className="public-depth-grid">
          <div>
            <h3>Kupno</h3>
            {quote.bids?.slice(0, 5)?.length ? quote.bids?.slice(0, 5)?.map((
            level, index) => <Fragment key={itemKey(level, index)}>
              <div className="book-row bid">
                  <span>{f(level.price, 10)}</span>
                  <span>{f(level.quantity, 6)}</span>
                </div></Fragment>) : <p>Brak danych.</p>}


          </div>
          <div>
            <h3>Sprzedaż</h3>
            {quote.asks?.slice(0, 5)?.length ? quote.asks?.slice(0, 5)?.map((
            level, index) => <Fragment key={itemKey(level, index)}>
              <div className="book-row ask">
                  <span>{f(level.price, 10)}</span>
                  <span>{f(level.quantity, 6)}</span>
                </div></Fragment>) : <p>Brak danych.</p>}


          </div>
        </div>
      </section>;
});
