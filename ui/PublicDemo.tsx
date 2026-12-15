import { useEffect, useMemo } from "react";
import { IconButton } from "./controls";
import { AppShell } from "./AppShell";
import { useWorkspaceRail } from "./workspace-rail";
import { workspaceHeadingFor } from "./workspace-heading-copy";
import { createWorkspaceRouter } from "./routing/router";
import { useWorkspaceModel } from "./workspace/model";
import { useWorkspaceLayout } from "./workspace/layout";
import { Navigation, WorkspaceHeader } from "./workspace/Navigation";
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

  return (
    <AppShell
      className="public-demo"
      workspaceHeading={workspaceHeadingFor(s.route.kind, variant.expanded())}
      leftRail={s.route.kind === "analytics" ? leftRail.width() : undefined}
      uiLayout={layout.mode()}
      fullWidth={variant.fullWidth()}
      theme={s.theme}
      route={s.route.kind}
      compactHeader={s.compact}
      phone={s.phone}
      panelRef={layout.panelRef}
      onScroll={layout.onScroll}
      header={<WorkspaceHeader model={model} router={router} layout={layout} />}
      navigation={<Navigation model={model} router={router} mobile />}
      sheet={{
        active: sheet(),
        className: "instrument-sheet",
        labelledBy: "market-sheet-title",
        height: "near-full",
        radius: "large",
        onDismiss: router.close,
        header:
        <header className="market-sheet-head">
            <div className="market-sheet-grip" aria-hidden="true" />
            <div className="market-sheet-heading">
              <span className="market-sheet-token" aria-hidden="true">
                {symbol()[0]}
              </span>
              <div>
                <h1 id="market-sheet-title" tabIndex={-1}>
                  {symbol()}
                </h1>
                <p>Symulacja · tylko odczyt</p>
              </div>
            </div>
            <IconButton
            type="button"
            className="market-sheet-close"
            aria-label="Zamknij panel instrumentu"
            onClick={router.close}
          >
              ×
            </IconButton>
          </header>,

        footer:
        <footer className="market-sheet-trade public-sheet-note">Symulacja · bez składania zleceń</footer>

      }}
    >
      <PageOutlet model={model} router={router} layout={layout} leftRail={leftRail} />
    </AppShell>);

}
