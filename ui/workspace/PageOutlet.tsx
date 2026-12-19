import { lazy, Suspense } from "react";
import { AnalyticsPage, type useAnalyticsModel } from "../AnalyticsPage";
import { ActionLink } from "../controls";
import { MarketPulse } from "../MarketPulse";
import { marketPath, workspacePaths } from "../market-route";
import { MarketDirectory, MarketPanel } from "./MarketViews";
import type { WorkspaceRouter } from "../routing/router";
import type { WorkspaceModel } from "./model";

const DemoChat = lazy(() => import("../DemoChat"));

export function PageOutlet({model, router, analytics}: {
  model: WorkspaceModel;
  router: WorkspaceRouter;
  analytics: ReturnType<typeof useAnalyticsModel>;
}) {
  const { s, symbol, market } = model;
  const { href, open } = router;
  const kind = s.route.kind;
  if (kind === "analytics") return <AnalyticsPage model={analytics} symbols={model.symbols} theme={s.theme}
    instrumentHref={symbol => href(marketPath(symbol))} open={(event, symbol) => open(event, marketPath(symbol))} />;

  const quote = kind === "home" ? market() : undefined;
  return <div className="public-demo-content">
    {quote && <MarketPulse symbols={model.symbols} favorites={model.popular} href={href}
      sampleFavorites selected={symbol()} book={{
        bid: quote.bids?.[0]?.price, ask: quote.asks?.[0]?.price, mark: quote.markPrice, funding: quote.fundingRate,
      }} open={open} />}
    {kind === "markets" && <MarketDirectory model={model} router={router} expanded={false} />}
    {(kind === "home" || kind === "instrument") && <MarketPanel model={model} />}
    {kind === "chat" && <Suspense fallback={null}><DemoChat /></Suspense>}
    {kind === "orders" && <ActionLink className="public-action" href={href(workspacePaths.markets)}
      onClick={event => open(event, workspacePaths.markets)}>Przejdź do rynków</ActionLink>}
  </div>;
}
