import { createReactSignalStore, useStore } from "@adsq/react-signal-store";
import { useState } from "react";

/** One external store per mounted component; React subscribes to immutable snapshots. */
export function useSignalStore<S extends object>(initial: S | (() => S)) {
  const [store] = useState(() => createReactSignalStore(typeof initial === "function" ? (initial as () => S)() : initial));
  const snapshot = useStore(store);
  return { store, snapshot };
}
