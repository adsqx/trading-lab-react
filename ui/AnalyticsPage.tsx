import { Fragment } from "react";
import type { ReactNode } from "react";
import { itemKey } from "./react/item-key";
import { bySymbol, rankMarket, trendPoints, type Rank } from "./market-queries";
import { ActionLink, Button, SearchField, Select, Toggle } from "./controls";
import { useEffect, useMemo, useRef } from "react";
import { useSignalStore } from "./react/store";
import type { WorkspaceRouter } from "./routing/router";
import { analytics, type AnalyticsDays, type AnalyticsPoint } from "./analytics-source";
import { PanelCard } from "./PanelCard";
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

export function AnalyticsPage(props: {symbols: readonly string[];theme: string;focused?: boolean;sidebar: ReactNode;instrumentHref: (symbol: string) => string;open: WorkspaceRouter["open"];}) {
  const {store,snapshot:s}=useSignalStore<{period:AnalyticsDays;symbol:string;queryText:string;rank:Rank}>(
    {period:1,symbol:"BTCUSDT",queryText:"",rank:"gainers"});
  const data=useMemo(()=>analytics(s.symbol,s.period),[s.symbol,s.period]);
  const picked=useMemo(()=>bySymbol(data.market,s.symbol),[data,s.symbol]);
  const entries=useMemo(()=>rankMarket(data.market,s.rank,s.queryText),[data,s.rank,s.queryText]);
  const options=()=>props.symbols;
  const result=()=>data;
  const market=()=>data.market;
  const selected=()=>picked;
  const history=()=>data.history;
  const revision=()=>s.symbol+":"+s.period+":"+data.updatedAt;
  const rows=()=>entries;
  const setPeriod=(period:AnalyticsDays)=>store.setValue(["period"],period);
  const setSymbol=(symbol:string)=>{if(props.symbols.includes(symbol))store.setValue(["symbol"],symbol);};
  const pnlTone = (x: number | null | undefined) => x == null ? "" : x > 0 ? "gain" : x < 0 ? "loss" : "";
  return <>
  {props.sidebar}
  <main className="content analytics-page workspace-route-flow" aria-labelledby="analytics-title">
  <div className="analytics-controls">
   <div className="analytics-actions">
    <label>Instrument <Select value={s.symbol} onChange={(e) => setSymbol(e.currentTarget.value)}>{options()?.map((symbol, index) => <Fragment key={itemKey(symbol, index)}><option value={symbol}>{symbol}</option></Fragment>)}</Select></label>
    <div role="group" aria-label="Okres" className="analytics-toggle">{([1, 3, 7] as const)?.map((n, index) => <Fragment key={itemKey(n, index)}><Toggle type="button" aria-pressed={s.period === n} onClick={() => setPeriod(n)}>{n} d</Toggle></Fragment>)}</div>
   </div>
  </div>
  <div className="analytics-updated" role="status">{"Czas symulacji: "+clock.format(data.updatedAt)}</div>
   <div className="analytics-metrics">
    <Metric label="Ostatnia cena" value={num(selected()?.price, priceFormat)} detail={s.symbol} />
    <Metric label="Zmiana 24 h" value={pct(selected()?.changePct)} detail="Sesja symulowana" tone={pnlTone(selected()?.changePct)} />
    <Metric label="Zakres 24 h" value={selected() ? num(selected()?.rangePct) + "%" : "—"} detail="Różnica maksimum i minimum względem minimum" />
    <Metric label="Obrót 24 h" value={num(selected()?.quoteVolume, compact)} detail="W walucie kwotowania" />
   </div>
   <article className="analytics-card">
    <header><div><h2>{s.symbol} · historia ceny</h2><p>Zamknięte świece · {s.period} d</p></div><ActionLink href={props.instrumentHref(s.symbol)} onClick={(e) => props.open(e, s.symbol)}>Otwórz wykres</ActionLink></header>
    <PriceTrend label={"Historia ceny " + s.symbol} points={history()} theme={props.theme} revision={revision()} />
    {result()?.errors.history ? <p className="analytics-note">{result()?.errors.history}</p> : null}
   </article>
   <article className="analytics-card">
    <header><div><h2>Skaner rynku</h2><p>Ranking notowań z ostatnich 24 h.</p></div><label>Szukaj pary <SearchField type="search" placeholder="np. ETH" value={s.queryText} onChange={(e) => {store.setValue(["queryText"],e.currentTarget.value);}} /></label></header>
    <div role="group" aria-label="Kolejność rankingu" className="analytics-toggle analytics-rank">{(Object.keys(rankLabels) as Rank[])?.map((rank, index) => <Fragment key={itemKey(rank, index)}><Toggle type="button" aria-pressed={s.rank === rank} onClick={() => {store.setValue(["rank"],rank);}}>{rankLabels[rank]}</Toggle></Fragment>)}</div>
    <div className="analytics-table-scroll"><table><thead><tr><th scope="col">Para</th><th scope="col">Cena</th><th scope="col">Zmiana 24 h</th><th scope="col">Zakres</th></tr></thead><tbody>
     {rows()?.length ? rows()?.map((row, index) => <Fragment key={itemKey(row, index)}><tr><th scope="row"><Button className="analytics-symbol" type="button" onClick={() => setSymbol(row.symbol)}>{row.symbol}</Button></th><td>{num(row.price, priceFormat)}</td><td className={pnlTone(row.changePct)}>{pct(row.changePct)}</td><td>{num(row.rangePct)}%</td></tr></Fragment>) : <tr><td colSpan={4}>{s.queryText ? "Nie znaleziono pasujących notowań." : "Brak notowań w tej kategorii."}</td></tr>}
    </tbody></table></div>
    {result()?.errors.market ? <p className="analytics-note">{result()?.errors.market}</p> : null}
   </article>
 </main>
 <aside className="right analytics-context workspace-route-flow" data-workspace-secondary aria-label="Kontekst analityki">
  <PanelCard className="summary analytics-context-card">
   <div className="card-head"><b>Sesja 24 h</b><span>{s.symbol}</span></div>
   <dl><div><dt>Maksimum</dt><dd>{num(selected()?.high, priceFormat)}</dd></div>
   <div><dt>Minimum</dt><dd>{num(selected()?.low, priceFormat)}</dd></div>
   <div><dt>Próba notowań</dt><dd>{market().length ? num(market().length) + " par" : "—"}</dd></div></dl>
   <p className="summary-note">{selected() ? "Znacznik notowania: " + clock.format(selected()!.time) + "." : "Oczekuję na notowanie wybranej pary."} Źródło: dane syntetyczne.</p>
  </PanelCard>
 </aside>
 </>;
}
