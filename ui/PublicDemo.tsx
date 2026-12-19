import { MarketDepth } from "./workspace/MarketViews";
import { useAnalyticsStore, type AnalyticsStore } from "./AnalyticsPage";
import { formatContract } from "./market-catalog";
import { workspacePaths } from "./market-route";
import { sessionSummary, workspaceSummary } from "./workspace-summary";
import { SummaryWidget } from "./workspace/SummaryWidget";
import { memo, useEffect, useMemo } from "react";
import { useStoreSelector } from "@adsq/react-signal-store";
import { ActionLink, IconButton } from "./controls";
import { AppShell } from "./AppShell";
import { useWorkspaceRail } from "./workspace-rail";
import { workspaceHeadingFor } from "./workspace-heading-copy";
import { createWorkspaceRouter } from "./routing/router";
import { selectRouteKind, selectSymbol, useWorkspaceField, useWorkspaceModel, type WorkspaceModel } from "./workspace/model";
import { useWorkspaceLayout } from "./workspace/layout";
import { Navigation, WorkspaceHeader, WorkspaceSidebar } from "./workspace/Navigation";
import { PageOutlet } from "./workspace/PageOutlet";
import { bySymbol } from "./market-queries";
import { catalog, daily, marketSnapshot } from "./simulator";
import { layoutForViewport } from "./layout-variant";

const WorkspaceContext = memo(function WorkspaceContext({model, analytics}: {
  model: WorkspaceModel;
  analytics: AnalyticsStore;
}) {
  const kind = useStoreSelector(model.store, selectRouteKind);
  const symbol = useStoreSelector(model.store, selectSymbol);
  const analyticsSymbol = useStoreSelector(analytics, state => kind === "analytics" ? state.symbol : undefined);
  const quote = marketSnapshot(symbol);
  const selected = analyticsSymbol ?? "BTCUSDT";
  const summary = kind === "analytics"
    ? sessionSummary(selected, bySymbol(daily, selected), daily.length)
    : workspaceSummary(kind, symbol, quote);
  return <><SummaryWidget data={summary} />
    {(kind === "home" || kind === "instrument") && <MarketDepth quote={quote} />}</>;
});

export function PublicDemo() {
  const model = useWorkspaceModel();
  const route = useWorkspaceField(model, "route");
  const phone = useWorkspaceField(model, "phone");
  const theme = useWorkspaceField(model, "theme");
  const compact = useWorkspaceField(model, "compact");
  const layout = useWorkspaceLayout(model);
  const { variant } = layout;
  const leftRail = useWorkspaceRail();
  const {listed,setRoute,sheet} = model;
  const {link,sync} = variant;
  const {reset} = layout;
  const router = useMemo(() => createWorkspaceRouter({
    listed,
    link,
    syncLayout: sync,
    commit(route) {
      setRoute(route);
      reset();
    },
    setTitle(value) {
      document.title = value;
    },
    focus(id) {
      document.getElementById(id)?.focus({ preventScroll: true });
    },
    sheet
  }),[listed,link,sync,setRoute,reset,sheet]);
  useEffect(() => router.mount(),[router]);

  const analytics = useAnalyticsStore();
  const kind = route.kind;
  const symbol = selectSymbol({route});
  const instrument = kind === "instrument" ? bySymbol(catalog, symbol) : undefined;
  const sheetOpen = phone && kind === "instrument";
  const heading = workspaceHeadingFor(kind, symbol, instrument ? formatContract(instrument.contractType) : "Instrument", sheetOpen);
  const linkKey = variant.value() + ":" + variant.fullWidth();

  return <AppShell
    className="public-demo"
    workspaceHeading={heading}
    leftRail={leftRail.width()}
    uiLayout={layoutForViewport(variant.value(), phone)}
    fullWidth={variant.fullWidth()}
    theme={theme}
    route={kind}
    compactHeader={compact}
    phone={phone}
    scrollRef={layout.scrollRef}
    onScroll={layout.onScroll}
    header={<WorkspaceHeader model={model} router={router} layout={layout} linkKey={linkKey} />}
    left={<WorkspaceSidebar model={model} router={router} leftRail={leftRail} linkKey={linkKey} />}
    context={<WorkspaceContext model={model} analytics={analytics} />}
    navigation={<Navigation model={model} router={router} linkKey={linkKey} mobile />}
    headingAction={sheetOpen
      ? <IconButton type="button" className="market-sheet-close" aria-label="Zamknij panel instrumentu" onClick={router.close}>×</IconButton>
      : heading.action && <ActionLink className="public-action" href={router.href(workspacePaths.markets)}
        onClick={event => router.open(event, workspacePaths.markets)}>{heading.action}</ActionLink>}
    sheet={{ active: sheetOpen, className: "instrument-sheet", height: "near-full", radius: "large",
      onDismiss: router.close,
      footer: <footer className="market-sheet-trade public-sheet-note">Symulacja · bez składania zleceń</footer>,
    }}
  >
    <PageOutlet model={model} router={router} analytics={analytics} linkKey={linkKey} />
  </AppShell>;
}
