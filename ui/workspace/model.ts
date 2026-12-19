import { createReactSignalStore, useStoreSelector } from "@adsq/react-signal-store";
import { useState } from "react";
import type { MarketRoute } from "../market-route";
import type { ChartInterval } from "../market-stream";
import { catalog } from "../simulator";
import { catalogQuery, lastQuery, selectRows } from "../market-queries";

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

/** One store and action set per mounted workspace. No root snapshot subscription. */
function createWorkspaceModel() {
  const store = createReactSignalStore<State>({
    route: {kind:"home"}, phone: matchMedia("(max-width:620px)").matches,
    compact:false, theme:"dark", interval:"5m", search:"", limit:pageSize,
  });
  const matches = lastQuery(catalogQuery(catalog).query);
  return {
    symbols, listed, popular, matches, store,
    snapshot: store.getSnapshot,
    sheet: () => selectSheet(store.getSnapshot()),
    setRoute: (route: MarketRoute) => store.setValue(["route"], route),
    setPhone: (phone: boolean) => store.setValue(["phone"], phone),
    setCompact: (compact: boolean) => store.setValue(["compact"], compact),
    setInterval: (interval: ChartInterval) => store.setValue(["interval"], interval),
    toggleTheme: () => store.transaction(draft => {draft.theme = draft.theme === "dark" ? "light" : "dark";}),
    showMore: () => store.transaction(draft => {draft.limit += pageSize;}),
    search: (value: string) => store.transaction(draft => {draft.search=value; draft.limit=pageSize;}),
  };
}

export const selectSymbol = ({route}: Pick<State,"route">) => route.kind === "instrument" ? route.symbol : "BTCUSDT";
export const selectSheet = ({phone, route}: Pick<State,"phone"|"route">) => phone && route.kind === "instrument";
export const selectRouteKind = ({route}: Pick<State,"route">) => route.kind;
export const selectTheme = ({theme}: Pick<State,"theme">) => theme;

export type WorkspaceModel = ReturnType<typeof createWorkspaceModel>;
export function useWorkspaceModel() {
  return useState(createWorkspaceModel)[0];
}
export function useWorkspaceField<K extends keyof State>(model: WorkspaceModel, key: K) {
  return useStoreSelector(model.store, state => state[key]);
}
