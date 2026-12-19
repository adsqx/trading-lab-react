import { MarketDepth } from "./workspace/MarketViews";
import { useAnalyticsModel } from "./AnalyticsPage";
import { formatContract } from "./market-catalog";
import { workspacePaths } from "./market-route";
import { sessionSummary, workspaceSummary } from "./workspace-summary";
import { SummaryWidget } from "./workspace/SummaryWidget";
import { useEffect, useMemo } from "react";
import { ActionLink, IconButton } from "./controls";
import { AppShell } from "./AppShell";
import { useWorkspaceRail } from "./workspace-rail";
import { workspaceHeadingFor } from "./workspace-heading-copy";
import { createWorkspaceRouter } from "./routing/router";
import { useWorkspaceModel } from "./workspace/model";
import { useWorkspaceLayout } from "./workspace/layout";
import { Navigation, WorkspaceHeader, WorkspaceSidebar } from "./workspace/Navigation";
import { PageOutlet } from "./workspace/PageOutlet";

export function PublicDemo() {
  const model = useWorkspaceModel();
  const { s, symbol, sheet } = model;
  const layout = useWorkspaceLayout(model);
  const { variant } = layout;
  const leftRail = useWorkspaceRail();
  const {listed,setRoute}=model;
  const {link,sync}=variant;
  const {reset}=layout;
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

  const analytics = useAnalyticsModel();
  const kind = s.route.kind;
  const instrument = model.selected();
  const heading = workspaceHeadingFor(kind, symbol(), instrument ? formatContract(instrument.contractType) : "Instrument", sheet());
  const quote = model.market();
  const summary = kind === "analytics"
    ? sessionSummary(analytics.s.symbol, analytics.selected, analytics.data.market.length)
    : workspaceSummary(kind, symbol(), quote);

  return <AppShell
    className="public-demo"
    workspaceHeading={heading}
    leftRail={leftRail.width()}
    uiLayout={layout.mode()}
    fullWidth={variant.fullWidth()}
    theme={s.theme}
    route={kind}
    compactHeader={s.compact}
    phone={s.phone}
    scrollRef={layout.scrollRef}
    onScroll={layout.onScroll}
    header={<WorkspaceHeader model={model} router={router} layout={layout} />}
    left={<WorkspaceSidebar model={model} router={router} leftRail={leftRail} />}
    context={<><SummaryWidget data={summary} />{(kind === "home" || kind === "instrument") && <MarketDepth quote={quote} />}</>}
    navigation={<Navigation model={model} router={router} mobile />}
    headingAction={sheet()
      ? <IconButton type="button" className="market-sheet-close" aria-label="Zamknij panel instrumentu" onClick={router.close}>×</IconButton>
      : heading.action && <ActionLink className="public-action" href={router.href(workspacePaths.markets)}
        onClick={event => router.open(event, workspacePaths.markets)}>{heading.action}</ActionLink>}
    sheet={{ active: sheet(), className: "instrument-sheet", height: "near-full", radius: "large",
      onDismiss: router.close,
      footer: <footer className="market-sheet-trade public-sheet-note">Symulacja · bez składania zleceń</footer>,
    }}
  >
    <PageOutlet model={model} router={router} analytics={analytics} />
  </AppShell>;
}
