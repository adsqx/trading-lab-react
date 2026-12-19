import { format } from "./model";
import type { MarketRoute } from "./market-route";
import type { marketSnapshot } from "./simulator";
import type { Value } from "./model";

export interface SummaryData {
  title: string;
  symbol: string;
  rows: ReadonlyArray<{ label: string; value: string }>;
  note: string;
}

const clock = new Intl.DateTimeFormat("pl-PL", { dateStyle: "short", timeStyle: "short" });

export function sessionSummary(symbol: string, sample?: { high?: Value; low?: Value; time?: number }, count?: number): SummaryData {
  const number = (v?: Value) => v == null ? "—" : format(v, 10);
  return {
    title: "Sesja 24 h", symbol,
    rows: [
      { label: "Maksimum", value: number(sample?.high) },
      { label: "Minimum", value: number(sample?.low) },
      ...(count == null ? [] : [{ label: "Próba notowań", value: count + " par" }]),
    ],
    note: (sample?.time == null ? "" : "Znacznik notowania: " + clock.format(sample.time) + ". ") + "Źródło: dane syntetyczne.",
  };
}

export function workspaceSummary(route: Exclude<MarketRoute["kind"], "analytics">, symbol: string, market: ReturnType<typeof marketSnapshot>): SummaryData {
  return route === "home" || route === "instrument"
    ? sessionSummary(symbol, { high: market.highPrice, low: market.lowPrice })
    : { title: "Tryb symulacji", symbol: "TYLKO ODCZYT", rows: [],
        note: route === "orders" ? "Zlecenia są niedostępne w publicznym symulatorze."
          : route === "chat" ? "Odpowiedzi czatu powstają lokalnie, bez połączenia z giełdą."
          : "Katalog pokazuje syntetyczne notowania bez połączenia z giełdą." };
}
