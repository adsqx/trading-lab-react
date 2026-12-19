import { Fragment } from "react";
import { itemKey } from "../react/item-key";

import { MarketChart } from "../ChartControls";
import { MarketTools, MarketMore, MarketListing } from "../MarketListing";
import { catalog, quotes, traces } from "../simulator";
import { marketPath } from "../market-route";
import { format as f, tone } from "../model";
import type { WorkspaceRouter } from "../routing/router";
import type { WorkspaceModel } from "./model";

export function MarketDirectory(props: {
  model: WorkspaceModel;
  router: WorkspaceRouter;
  expanded: boolean;
}) {
  const { s, matches, search, showMore } = props.model;
  const { href, open } = props.router;
  return (
    <section
      className={props.expanded ? "markets-directory-panel workspace-route-flow" : undefined}
      aria-label="Rynki w symulatorze"
    >
      <div className="markets-menu markets-full public-market-list">
        <MarketTools
          id="public-market-search"
          query={s.search}
          count={matches().length}
          total={catalog.length}
          onQuery={search}
        />
        <ul className="markets-list" aria-label="Instrumenty w symulatorze">
          {matches().slice(0, s.limit)?.map((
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
        {!matches().length ?
        <p role="status" className="markets-note">
            Nie znaleziono pasujących instrumentów.
          </p> : null}

        {matches().length > s.limit ?
        <MarketMore showMore={showMore} /> : null}

      </div>
    </section>);

}

export function MarketPanel(props: {model: WorkspaceModel;}) {
  const { s, market, symbol, selected, sheet, setInterval } = props.model;
  return (
    <>
      <section className="card graph public-demo-graph" aria-label="Wykres rynku">
        <header className="card-head">
          <b>{symbol()}</b>
          <span role="status">Cena: symulacja</span>
        </header>
        <div className="price">
          <strong>{f(market().lastPrice, 10)}</strong>
          <small>{selected()?.quoteAsset}</small>
          <span className={tone(market().priceChangePercent)}>
            {market().priceChangePercent == null ? "—" : f(market().priceChangePercent) + "%"}
          </span>
          <small className="mobile-quote-state" role="status">
            symulacja
          </small>
        </div>
        <MarketChart
          symbol={symbol()}
          interval={s.interval}
          onInterval={setInterval}
          tall={sheet()}
          theme={s.theme}
        />
        <div className="market-strip">
          <span>
            24H MAX <b>{f(market().highPrice)}</b>
          </span>
          <span>
            24H MIN <b>{f(market().lowPrice)}</b>
          </span>
          <span>
            OBRÓT 24H <b>{f(market().quoteVolume, 0)}</b>
          </span>
        </div>
      </section>
    </>);
}

export function MarketDepth({ quote }: { quote: ReturnType<WorkspaceModel["market"]> }) {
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
}
