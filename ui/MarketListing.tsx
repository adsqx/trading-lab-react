import { Button, SearchField } from "./controls";
import { formatContract, type Instrument } from "./market-catalog";
import type { Quote } from "./simulator";
import { tone } from "./model";
import { sparkPath } from "./sparkline";
import { dailyMove, directoryPrice } from "./directory-values";
import "./market-directory.css";

type DirectoryProps = {
  id: string;
  query: string;
  total: number;
  count: number;
  status?: string;
  onQuery: (value: string) => void;
};

export function MarketTools(props: DirectoryProps) {
  return <>
    <header className="market-directory-head">
      <div className="directory-count">
        <strong>Instrumenty</strong>
        <small aria-live="polite">{props.query.trim() ? props.count + " / " : ""}{props.total}</small>
      </div>
      <label className="directory-filter" htmlFor={props.id}>
        <span className="sr-only">Szukaj instrumentu w symulatorze</span>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <circle cx="10.5" cy="10.5" r="6.8" /><path d="m16 16 5 5" />
        </svg>
        <SearchField id={props.id} className="market-filter" placeholder="Szukaj pary, np. ETH lub USDC"
        value={props.query} autoComplete="off" maxLength={70} onChange={(e) => props.onQuery(e.currentTarget.value)} />
      </label>
    </header>
    {props.status ? <p className="quote-status" role="status">{props.status}</p> : null}
    <div className="market-titles">
      <span>Instrument</span><span className="directory-kind">Kontrakt</span>
      <span className="directory-trace" title="24 syntetyczne próbki godzinne">Przebieg</span>
      <span><span className="directory-wide">Ostatnia </span>cena</span>
      <span>Zmiana 24 h</span>
    </div>
  </>;
}

export function MarketMore(props: {showMore: () => void;}) {
  return <Button className="market-load-more" type="button" onClick={() => props.showMore()}>Pokaż więcej instrumentów</Button>;
}

/** Hourly samples; the percentage uses the full simulated day. */
export function MarketTrace(props: {samples?: readonly number[];}) {
  const path=sparkPath(props.samples??[]);
  return path
    ? <svg viewBox="0 0 84 28" aria-hidden="true">
        <path d={path} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    : <span className="directory-no-trace" aria-hidden="true">—</span>;
}

export function MarketListing(props: {item: Instrument;quote?: Quote;samples?: readonly number[];}) {
  const item = () => props.item;
  const kind = () => formatContract(item().contractType);
  const mark = () => Array.from(item().baseAsset.replace(/^10{2,}(?=\p{L})/u, "")).slice(0, 2).join("");
  const price = () => directoryPrice(props.quote?.price);
  const change = () => dailyMove(props.quote?.change);
  return <>
    <span className="directory-name">
      <span className="directory-mark" aria-hidden="true">{mark()}</span>
      <span className="market-pair" title={item().symbol}>
        <strong>{item().baseAsset}<span className="directory-unit"> / {item().quoteAsset}</span></strong>
        <small>{item().symbol}</small>
      </span>
    </span>
    <span className="directory-kind">{kind()}</span>
    <span className="directory-trace" aria-hidden="true"><MarketTrace samples={props.samples} /></span>
    <span className="market-quote" title={price() + " " + item().quoteAsset}>{price()}</span>
    <span className={"market-change " + tone(props.quote?.change)} title={change()}>{change()}</span>
  </>;
}
