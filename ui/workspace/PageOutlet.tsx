import { lazy, Suspense } from "react";
import { AnalyticsPage } from "../AnalyticsPage";
import { ActionLink } from "../controls";
import { HomeHero } from "../HomeHero";
import { WorkspacePageHeader } from "../WorkspacePageHeader";
import { MarketPulse } from "../MarketPulse";
import { marketPath, workspacePaths } from "../market-route";
import { formatContract } from "../market-catalog";
import { MarketDirectory, MarketPanel } from "./MarketViews";
import { AnalyticsSidebar } from "./Navigation";
import type { useWorkspaceRail } from "../workspace-rail";
import type { WorkspaceRouter } from "../routing/router";
import type { WorkspaceModel } from "./model";
import type { WorkspaceLayout } from "./layout";

const DemoChat = lazy(() => import("../DemoChat"));

export function PageOutlet(props: {
  model: WorkspaceModel;
  router: WorkspaceRouter;
  layout: WorkspaceLayout;
  leftRail: ReturnType<typeof useWorkspaceRail>;
}) {
  const { model, router } = props;
  const { s, symbol, selected, sheet, market } = model;
  const { variant } = props.layout;
  const { href, open } = router;
  const homeIntro = () =>
  <WorkspacePageHeader
    className="account-hero public-hero"
    id="trading-home-title"
    eyebrow="SYMULACJA RYNKU · TYLKO ODCZYT"
    title="Przegląd rynku"
    description="Dane syntetyczne. Ten symulator działa lokalnie i nie jest połączony z giełdą."
  >
      <ActionLink
      className="public-action"
      href={href(workspacePaths.markets)}
      onClick={(e) => open(e, workspacePaths.markets)}
    >
        Przeglądaj rynki
      </ActionLink>
    </WorkspacePageHeader>;

  const instrumentHeader = () =>
  <WorkspacePageHeader
    id="instrument-page-title"
    className="workspace-route-intro"
    title={symbol()}
    eyebrow="SYMULACJA RYNKU"
    description={(selected() ? formatContract(selected()!.contractType) : "Instrument") + " · tylko odczyt"}
  >
      <ActionLink
      className="instrument-back-link"
      href={href(workspacePaths.markets)}
      onClick={(e) => open(e, workspacePaths.markets)}
    >
        Wszystkie rynki
      </ActionLink>
    </WorkspacePageHeader>;

  const desktopInstrumentHeader = () => variant.expanded() && !s.phone && s.route.kind === "instrument";

  return (
    <>
      {variant.expanded() && s.route.kind === "home" ?
      <HomeHero>{homeIntro()}</HomeHero> : null}

      {desktopInstrumentHeader() ?
      <HomeHero>{instrumentHeader()}</HomeHero> : null}

      {s.route.kind !== "analytics" ?
      <main className={[
      "content public-demo-content",


      s.route.kind === "chat" ||
      s.route.kind === "orders" ||
      s.route.kind === "markets" && !variant.expanded() ? "workspace-route-flow" : ""].filter(Boolean).join(" ")}

      >
          {s.route.kind === "home" ? <>
            {!variant.expanded() ? <>{homeIntro()}</> : null}
            <MarketPulse
            symbols={model.symbols}
            favorites={model.popular}
            href={href}
            sampleFavorites
            selected={symbol()}
            book={{
              bid: market().bids?.[0]?.price,
              ask: market().asks?.[0]?.price,
              mark: market().markPrice,
              funding: market().fundingRate
            }}
            open={open}
          />
          </> : null}
          {s.route.kind === "markets" ?
        <MarketDirectory model={model} router={router} expanded={variant.expanded()} /> : null}

          {s.route.kind === "instrument" && !sheet() && !desktopInstrumentHeader() ? <>
            {instrumentHeader()}
          </> : null}
          {s.route.kind === "home" || s.route.kind === "instrument" ?
        <MarketPanel model={model} /> : null}

          {s.route.kind === "chat" ?
        <Suspense fallback={null}><DemoChat /></Suspense> : null}

          {s.route.kind === "orders" ?
        <ActionLink
          className="public-action"
          href={href(workspacePaths.markets)}
          onClick={(e) => open(e, workspacePaths.markets)}
        >
              Przejdź do rynków
            </ActionLink> : null}

        </main> : null}

      {s.route.kind === "analytics" ?
      <AnalyticsPage
        symbols={model.symbols}
        theme={s.theme}
        sidebar={<AnalyticsSidebar model={model} router={router} leftRail={props.leftRail} />}
        instrumentHref={(symbol) => href(marketPath(symbol))}
        open={(event, symbol) => open(event, marketPath(symbol))}
      /> : null}

    </>);

}
