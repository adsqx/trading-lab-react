import type { MarketRoute } from "./market-route";

export interface WorkspaceHeadingData {
  id: string;
  title: string;
  eyebrow: string;
  description: string;
  action?: string;
}

export function workspaceHeadingFor(route: MarketRoute["kind"], symbol: string, contract: string, sheet: boolean): WorkspaceHeadingData {
  const market = { eyebrow: "SYMULACJA RYNKU" };
  switch (route) {
    case "home": return { ...market, id: "trading-home-title", title: "Przegląd rynku",
      description: "Dane syntetyczne. Ten symulator działa lokalnie i nie jest połączony z giełdą.", action: "Przeglądaj rynki" };
    case "instrument": return { ...market, id: sheet ? "market-sheet-title" : "instrument-page-title", title: symbol,
      description: sheet ? "Symulacja · tylko odczyt" : contract + " · tylko odczyt", action: sheet ? undefined : "Wszystkie rynki" };
    case "markets": return { ...market, id: "market-directory-title", title: "Rynki Krypto",
      description: "Wybierz instrument z katalogu. Wykresy i ceny pochodzą z lokalnej symulacji, nie z giełdy." };
    case "analytics": return { ...market, id: "analytics-title", title: "Analityka", description: "Zmiany cen i zakresy w symulowanej sesji." };
    case "chat": return { ...market, id: "workspace-route-title", title: "Czat", description: "Lokalna symulacja bez AI. Odpowiedzi pochodzą z krótkiego słownika." };
    case "orders": return { ...market, id: "workspace-route-title", title: "Zlecenia", description: "Symulator pokazuje fikcyjny rynek. Zlecenia nie są obsługiwane." };
  }
}
