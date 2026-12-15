import { useMemo } from "react";
import { useSignalStore } from "../react/store";
import type { MarketRoute } from "../market-route";
import type { ChartInterval } from "../market-stream";
import { catalog, marketSnapshot } from "../simulator";
import { bySymbol, catalogQuery, lastQuery, selectRows } from "../market-queries";

type State = {
  route: MarketRoute;
  phone: boolean;
  compact: boolean;
  theme: "dark" | "light";
  interval: ChartInterval;
  search: string;
  limit: number;
};

const pageSize = 48;
const symbols = catalog.map(item => item.symbol);
const listed = new Set(symbols);
const popular = selectRows(["BTCUSDT", "ETHUSDT", "SOLUSDT"], symbol => listed.has(symbol));

/** State and memoized queries belong to one mounted workspace. */
export function useWorkspaceModel() {
  const {store, snapshot:s} = useSignalStore<State>(() => ({
    route: {kind:"home"}, phone: matchMedia("(max-width:620px)").matches,
    compact:false, theme:"dark", interval:"5m", search:"", limit:pageSize,
  }));
  const actions = useMemo(() => {
    const directory = lastQuery(catalogQuery(catalog).query);
    const find = lastQuery((key: string) => bySymbol(catalog,key));
    const symbol = () => {
      const route = store.getSnapshot().route;
      return route.kind === "instrument" ? route.symbol : "BTCUSDT";
    };
    return {
      symbols, listed, popular, symbol,
      snapshot: store.getSnapshot,
      selected: () => find(symbol()),
      market: () => marketSnapshot(symbol()),
      matches: () => directory(store.getSnapshot().search),
      sheet: () => store.getSnapshot().phone && store.getSnapshot().route.kind === "instrument",
      setRoute: (route: MarketRoute) => store.setValue(["route"], route),
      setPhone: (phone: boolean) => store.setValue(["phone"], phone),
      setCompact: (compact: boolean) => store.setValue(["compact"], compact),
      setInterval: (interval: ChartInterval) => store.setValue(["interval"], interval),
      toggleTheme: () => store.transaction(draft => {draft.theme = draft.theme === "dark" ? "light" : "dark";}),
      showMore: () => store.transaction(draft => {draft.limit += pageSize;}),
      search: (value: string) => store.transaction(draft => {draft.search=value; draft.limit=pageSize;}),
    };
  },[store]);
  return {s,...actions};
}

export type WorkspaceModel = ReturnType<typeof useWorkspaceModel>;
