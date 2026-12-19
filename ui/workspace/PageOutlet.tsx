import { lazy, memo, Suspense } from "react";
import { useStoreSelector } from "@adsq/react-signal-store";
import { AnalyticsPage, type AnalyticsStore } from "../AnalyticsPage";
import { ActionLink } from "../controls";
import { MarketPulse } from "../MarketPulse";
import { marketPath, workspacePaths } from "../market-route";
import { MarketDirectory, MarketPanel } from "./MarketViews";
import { marketSnapshot } from "../simulator";
import type { WorkspaceRouter } from "../routing/router";
import { selectRouteKind, type WorkspaceModel } from "./model";

const DemoChat = lazy(() => import("../DemoChat"));

export const PageOutlet = memo(function PageOutlet({model, router, analytics}: {
  model: WorkspaceModel;
  router: WorkspaceRouter;
  analytics: AnalyticsStore;
  linkKey: string;
}) {
  const { href, open } = router;
  const kind = useStoreSelector(model.store, selectRouteKind);
  if (kind === "analytics") return <AnalyticsPage store={analytics} model={model}
    instrumentHref={symbol => href(marketPath(symbol))} open={(event, symbol) => open(event, marketPath(symbol))} />;

  const quote = kind === "home" ? marketSnapshot("BTCUSDT") : undefined;
  return <div className="public-demo-content">
    {quote && <MarketPulse symbols={model.symbols} favorites={model.popular} href={href}
      sampleFavorites selected="BTCUSDT" book={{
        bid: quote.bids?.[0]?.price, ask: quote.asks?.[0]?.price, mark: quote.markPrice, funding: quote.fundingRate,
      }} open={open} />}
    {kind === "markets" && <MarketDirectory model={model} router={router} expanded={false} />}
    {(kind === "home" || kind === "instrument") && <MarketPanel model={model} />}
    {kind === "chat" && <Suspense fallback={null}><DemoChat /></Suspense>}
    {kind === "orders" && <ActionLink className="public-action" href={href(workspacePaths.markets)}
      onClick={event => open(event, workspacePaths.markets)}>Przejdź do rynków</ActionLink>}
  </div>;
});
