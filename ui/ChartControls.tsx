import { SegmentedControl, type Segment } from "./SegmentedControl";
import { WorkerChart } from "./WorkerChart";
import type { ChartInterval } from "./market-stream";
import "./chart-terminal.css";

const intervalOptions: readonly Segment<ChartInterval>[] = [
{ value: "1s", label: "1s" }, { value: "30s", label: "30s" }, { value: "1m", label: "1m" },
{ value: "5m", label: "5m" }, { value: "15m", label: "15m" }];


/** All home and instrument charts share one lifecycle, with a fresh renderer per feed. */
export function MarketChart(props: {
  symbol: string;interval: ChartInterval;onInterval: (value: ChartInterval) => void;
  tall?: boolean;theme: string;
}) {
  return <section className="terminal-chart" aria-label={"Notowania " + props.symbol}>
    <SegmentedControl variant="chart-toolbar" label="Interwał wykresu" options={intervalOptions}
    value={props.interval} onChange={props.onInterval} />
    <WorkerChart key={props.symbol + "|" + props.interval}
      series={{symbol:props.symbol,interval:props.interval}} tall={props.tall} theme={props.theme} />
  </section>;
}
