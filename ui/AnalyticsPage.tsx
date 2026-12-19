import { bySymbol, rankMarket, trendPoints, type Rank } from "./market-queries";
import { ActionLink, Button, SearchField, Select, Toggle } from "./controls";
import { useEffect, useMemo, useRef, useState } from "react";
import { createReactSignalStore, useStoreSelector } from "@adsq/react-signal-store";
import { daily } from "./simulator";
import { sessionEnd } from "./market-stream";
import { selectTheme, type WorkspaceModel } from "./workspace/model";
import type { WorkspaceRouter } from "./routing/router";
import { analytics, type AnalyticsDays, type AnalyticsPoint } from "./analytics-source";
import "./analytics-page.css";

const format = new Intl.NumberFormat("pl-PL", { maximumFractionDigits: 2 });
const priceFormat = new Intl.NumberFormat("pl-PL", { maximumFractionDigits: 10 });
const compact = new Intl.NumberFormat("pl-PL", { notation: "compact", maximumFractionDigits: 1 });
const clock = new Intl.DateTimeFormat("pl-PL", { dateStyle: "short", timeStyle: "short" });
const tick = new Intl.DateTimeFormat("pl-PL", { hour: "2-digit", minute: "2-digit" });
const dailyTick = new Intl.DateTimeFormat("pl-PL", { month: "numeric", day: "numeric" });
const num = (v: number | null | undefined, fmt = format) => typeof v === "number" && Number.isFinite(v) ? fmt.format(v) : "—";
const pct = (v: number | undefined) => typeof v === "number" && Number.isFinite(v) ? (v > 0 ? "+" : "") + num(v) + "%" : "—";
const rankLabels: Record<Rank, string> = { gainers: "Wzrosty", losers: "Spadki", range: "Największy zakres" };

function Metric(props: {label: string;value: string;detail: string;tone?: string;}) {
  return <article className="analytics-metric"><span>{props.label}</span><strong className={props.tone}>{props.value}</strong><small>{props.detail}</small></article>;
}
function PriceTrend(props: {points: AnalyticsPoint[];label: string;theme: string;revision: string;valueFormat?: Intl.NumberFormat;}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const points=useMemo(()=>trendPoints(props.points),[props.points]);
  const clean = () => points;
  function draw(el:HTMLCanvasElement, points: AnalyticsPoint[], theme: string, fmt: Intl.NumberFormat) {
    const w = el.clientWidth,h = el.clientHeight;
    const ctx = el.getContext("2d");if (!ctx || w < 1 || h < 1) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    if (el.width !== Math.round(w * dpr)) el.width = Math.round(w * dpr);
    if (el.height !== Math.round(h * dpr)) el.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);ctx.clearRect(0, 0, w, h);
    if (points.length < 2) return;
    const light = theme === "light",fg = light ? "#5f5371" : "#c4b8dc",line = light ? "#6a36c3" : "#ba94ff";
    const fill = ctx.createLinearGradient(0, 12, 0, h - 26);
    fill.addColorStop(0, light ? "#8b4ddb3d" : "#ab78f549");fill.addColorStop(1, "transparent");
    const min = Math.min(...points.map((x) => x.price)),max = Math.max(...points.map((x) => x.price));
    const pad = max > min ? (max - min) * .09 : Math.max(Math.abs(min) * .003, .000001);
    const ceiling = max + pad,floor = min - pad;
    const latest = points.at(-1)!,earliest = points[0]!;
    const elapsed = Math.max(1, latest.time - earliest.time);
    ctx.font = "11px system-ui";ctx.textAlign = "left";
    const right = Math.max(56, Math.min(w * .38, Math.max(ctx.measureText(fmt.format(ceiling)).width, ctx.measureText(fmt.format(floor)).width) + 12));
    const x = (t: number) => 6 + (w - right - 10) * (t - earliest.time) / elapsed;
    const y = (v: number) => 12 + (h - 38) * (ceiling - v) / (ceiling - floor);
    for (let i = 0; i < 4; i++) {const value = ceiling - (ceiling - floor) * i / 3,pos = y(value);ctx.strokeStyle = light ? "#6c4a9226" : "#bc9def33";ctx.beginPath();ctx.moveTo(6, pos);ctx.lineTo(w - right, pos);ctx.stroke();ctx.fillStyle = fg;ctx.fillText(fmt.format(value), w - right + 5, pos + 4, right - 5);}
    const trace = () => {points.forEach((p, i) => {if (i === 0) ctx.moveTo(x(p.time), y(p.price));else ctx.lineTo(x(p.time), y(p.price));});};
    ctx.beginPath();trace();ctx.lineTo(x(latest.time), h - 26);ctx.lineTo(x(earliest.time), h - 26);ctx.closePath();ctx.fillStyle = fill;ctx.fill();
    ctx.beginPath();trace();ctx.lineWidth = 2;ctx.strokeStyle = line;ctx.stroke();
    const axisTick = elapsed > 86_400_000 ? dailyTick : tick;
    ctx.fillStyle = fg;ctx.fillText(axisTick.format(earliest.time), 6, h - 6);
    ctx.textAlign = "right";ctx.fillText(axisTick.format(latest.time), w - right, h - 6);
  }
  const {theme,valueFormat}=props;
  useEffect(() => {
    const node=canvas.current;
    if(!node)return;
    const paint=()=>draw(node,points,theme,valueFormat??priceFormat);
    const resize=new ResizeObserver(paint);resize.observe(node);paint();
    return () => resize.disconnect();
  },[points,theme,valueFormat]);
  return <div className="analytics-chart-wrap">
  <canvas ref={canvas} data-theme={props.theme} data-revision={props.revision} className="analytics-trend" role="img" aria-label={props.label + (clean().length >= 2 ? ": od " + num(clean()[0]?.price, props.valueFormat ?? priceFormat) + " do " + num(clean().at(-1)?.price, props.valueFormat ?? priceFormat) : ": brak wystarczających danych")} />
  {clean().length < 2 ? <p role="status">Za mało danych, żeby narysować wykres.</p> : null}
 </div>;
}

type AnalyticsState = {period: AnalyticsDays; symbol: string; queryText: string; rank: Rank};
function createAnalyticsStore() {
  return createReactSignalStore<AnalyticsState>({period:1,symbol:"BTCUSDT",queryText:"",rank:"gainers"});
}
export type AnalyticsStore = ReturnType<typeof createAnalyticsStore>;
export function useAnalyticsStore() {
  return useState(createAnalyticsStore)[0];
}
function setSymbol(store: AnalyticsStore, symbols: readonly string[], symbol: string) {
  if (symbols.includes(symbol)) store.setValue(["symbol"], symbol);
}
const pnlTone = (x: number | null | undefined) => x == null ? "" : x > 0 ? "gain" : x < 0 ? "loss" : "";

function AnalyticsControls({store, symbols}: {store:AnalyticsStore;symbols:readonly string[]}) {
  const symbol = useStoreSelector(store, state => state.symbol);
  const period = useStoreSelector(store, state => state.period);
  return <div className="analytics-controls">
   <div className="analytics-actions">
    <label>Instrument <Select value={symbol} onChange={event => setSymbol(store,symbols,event.currentTarget.value)}>
      {symbols.map(value => <option key={value} value={value}>{value}</option>)}
    </Select></label>
    <div role="group" aria-label="Okres" className="analytics-toggle">
      {([1, 3, 7] as const).map(days => <Toggle key={days} type="button" aria-pressed={period === days}
        onClick={() => store.setValue(["period"],days)}>{days} d</Toggle>)}
    </div>
   </div>
  </div>;
}

function AnalyticsMetrics({store}: {store: AnalyticsStore}) {
  const symbol = useStoreSelector(store, state => state.symbol);
  const selected = bySymbol(daily,symbol);
  return <>
    <div className="analytics-updated" role="status">{"Czas symulacji: "+clock.format(sessionEnd)}</div>
    <div className="analytics-metrics">
      <Metric label="Ostatnia cena" value={num(selected?.price,priceFormat)} detail={symbol} />
      <Metric label="Zmiana 24 h" value={pct(selected?.changePct)} detail="Sesja symulowana" tone={pnlTone(selected?.changePct)} />
      <Metric label="Zakres 24 h" value={selected ? num(selected.rangePct)+"%" : "—"} detail="Różnica maksimum i minimum względem minimum" />
      <Metric label="Obrót 24 h" value={num(selected?.quoteVolume,compact)} detail="W walucie kwotowania" />
    </div>
  </>;
}

type HistoryProps = {
  store: AnalyticsStore;
  model: WorkspaceModel;
  instrumentHref: (symbol: string) => string;
  open: WorkspaceRouter["open"];
};
function AnalyticsHistory({store,model,instrumentHref,open}: HistoryProps) {
  const symbol = useStoreSelector(store, state => state.symbol);
  const period = useStoreSelector(store, state => state.period);
  const theme = useStoreSelector(model.store, selectTheme);
  const data = useMemo(() => analytics(symbol,period),[symbol,period]);
  return <article className="analytics-card">
    <header>
      <div><h2>{symbol} · historia ceny</h2><p>Zamknięte świece · {period} d</p></div>
      <ActionLink href={instrumentHref(symbol)} onClick={event => open(event,symbol)}>Otwórz wykres</ActionLink>
    </header>
    <PriceTrend label={"Historia ceny " + symbol} points={data.history} theme={theme}
      revision={symbol + ":" + period + ":" + data.updatedAt} />
    {data.errors.history && <p className="analytics-note">{data.errors.history}</p>}
  </article>;
}

function AnalyticsScanner({store,symbols}: {store:AnalyticsStore;symbols:readonly string[]}) {
  const query = useStoreSelector(store, state => state.queryText);
  const rank = useStoreSelector(store, state => state.rank);
  const rows = useMemo(() => rankMarket(daily,rank,query),[rank,query]);
  return <article className="analytics-card">
    <header>
      <div><h2>Skaner rynku</h2><p>Ranking notowań z ostatnich 24 h.</p></div>
      <label>Szukaj pary <SearchField type="search" placeholder="np. ETH" value={query}
        onChange={event => store.setValue(["queryText"],event.currentTarget.value)} /></label>
    </header>
    <div role="group" aria-label="Kolejność rankingu" className="analytics-toggle analytics-rank">
      {(Object.keys(rankLabels) as Rank[]).map(value => <Toggle key={value} type="button" aria-pressed={rank === value}
        onClick={() => store.setValue(["rank"],value)}>{rankLabels[value]}</Toggle>)}
    </div>
    <div className="analytics-table-scroll"><table>
      <thead><tr><th scope="col">Para</th><th scope="col">Cena</th><th scope="col">Zmiana 24 h</th><th scope="col">Zakres</th></tr></thead>
      <tbody>{rows.length ? rows.map(row => <tr key={row.symbol}>
        <th scope="row"><Button className="analytics-symbol" type="button" onClick={() => setSymbol(store,symbols,row.symbol)}>{row.symbol}</Button></th>
        <td>{num(row.price,priceFormat)}</td><td className={pnlTone(row.changePct)}>{pct(row.changePct)}</td><td>{num(row.rangePct)}%</td>
      </tr>) : <tr><td colSpan={4}>{query ? "Nie znaleziono pasujących notowań." : "Brak notowań w tej kategorii."}</td></tr>}</tbody>
    </table></div>
  </article>;
}

export function AnalyticsPage(props: HistoryProps) {
  return <div className="analytics-page">
    <AnalyticsControls store={props.store} symbols={props.model.symbols} />
    <AnalyticsMetrics store={props.store} />
    <AnalyticsHistory {...props} />
    <AnalyticsScanner store={props.store} symbols={props.model.symbols} />
  </div>;
}
