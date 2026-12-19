import { PanelCard } from "../PanelCard";
import type { SummaryData } from "../workspace-summary";

export function SummaryWidget({ data }: { data: SummaryData }) {
  return <PanelCard className="summary analytics-context-card">
    <div className="card-head"><b>{data.title}</b><span>{data.symbol}</span></div>
    {data.rows.length > 0 && <dl>
      {data.rows.map(row => <div key={row.label}><dt>{row.label}</dt><dd>{row.value}</dd></div>)}
    </dl>}
    <p className="summary-note">{data.note}</p>
  </PanelCard>;
}
