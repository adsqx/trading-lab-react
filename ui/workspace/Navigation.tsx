import { Fragment, memo } from "react";
import { useStoreSelector } from "@adsq/react-signal-store";
import { itemKey } from "../react/item-key";

import { IconButton } from "../controls";
import { useWorkspaceRail, WorkspaceRailHead, RailSymbol, RailMore } from "../workspace-rail";
import { NavIcon } from "../NavIcon";
import { InstrumentLookup } from "../InstrumentLookup";
import { Wordmark } from "../Wordmark";
import { MobileTopBarTransform } from "../MobileTopBarTransform";
import { DesktopLayoutPicker, LayoutWidthButton, MobileLayoutPicker } from "../LayoutVariantButton";
import { layoutForViewport } from "../layout-variant";
import { catalog } from "../simulator";
import { marketPath, workspacePaths, type MarketRoute } from "../market-route";
import type { WorkspaceRouter } from "../routing/router";
import { selectRouteKind, selectTheme, type WorkspaceModel } from "./model";
import type { WorkspaceLayout } from "./layout";
// This key invalidates hrefs when URL-owned layout preferences change while the router stays stable.
type NavigationProps = {model: WorkspaceModel;router: WorkspaceRouter;linkKey: string;};
const destinations = [
{ kind: "home", label: "Panel" },
{ kind: "markets", label: "Rynki" },
{ kind: "chat", label: "Czat" },
{ kind: "orders", label: "Zlecenia" },
{ kind: "analytics", label: "Analityka" }] as
const;
function active(route: MarketRoute["kind"], item: keyof typeof workspacePaths) {
  return (route === "instrument" ? "markets" : route) === item;
}
export const WorkspaceSidebar = memo(function WorkspaceSidebar(
props: NavigationProps & {leftRail: ReturnType<typeof useWorkspaceRail>;})
{
  const {
    leftRail,
    model: { store, popular },
    router: { href, open }
  } = props;
  const kind = useStoreSelector(store, selectRouteKind);
  return (
    <aside className="sidebar workspace-left-rail" aria-label="Lewy panel Trading Lab">
      <WorkspaceRailHead width={leftRail.width()} select={leftRail.save} />
      <nav aria-label="Nawigacja boczna">
        {destinations?.map((
        item, index) => <Fragment key={itemKey(item, index)}>
          <a


            href={href(workspacePaths[item.kind])}
            aria-current={active(kind, item.kind) ? "page" : undefined}
            aria-label={item.label}
            title={item.label}
            onClick={(e) => open(e, workspacePaths[item.kind])} className={["nav", active(kind, item.kind) ? "active" : ""].filter(Boolean).join(" ")}
          >
              <NavIcon name={item.kind} />
              <span className="workspace-rail-label">{item.label}</span>
            </a></Fragment>)}


      </nav>
      {leftRail.width() !== "icons" ?
      <div className="workspace-rail-shortcuts">
          <div className="nav-caption">POPULARNE RYNKI</div>
          {popular?.map((
        symbol, index) => <Fragment key={itemKey(symbol, index)}>
          <a
            title={symbol}
            aria-label={symbol}
            href={href(marketPath(symbol))}
            onClick={(e) => open(e, marketPath(symbol))}
          >
                <RailSymbol symbol={symbol} />
              </a></Fragment>)}


          <a
          className="workspace-watch-more"
          href={href(workspacePaths.markets)}
          onClick={(e) => open(e, workspacePaths.markets)}
        >
            <RailMore />
            Cały katalog w Rynkach
          </a>
        </div> : null}

    </aside>);

});
export const Navigation = memo(function Navigation(props: NavigationProps & {mobile?: boolean;}) {
  const {
    model: { store },
    router: { href, open }
  } = props;
  const kind = useStoreSelector(store, selectRouteKind);
  const mobile = props.mobile;
  return (
    <nav
      className={"lab-nav " + (mobile ? "phone-nav" : "top-quick-nav")}
      aria-label={mobile ? "Nawigacja mobilna" : "Nawigacja"}
    >
      {destinations?.map((
      item, index) => <Fragment key={itemKey(item, index)}>
        <a
          href={href(workspacePaths[item.kind])}
          aria-current={active(kind, item.kind) ? "page" : undefined}
          onClick={(e) => open(e, workspacePaths[item.kind])}
        >
            <NavIcon name={item.kind} />
            {item.label}
          </a></Fragment>)}


    </nav>);

});
export const WorkspaceHeader = memo(function WorkspaceHeader(props: NavigationProps & {layout: WorkspaceLayout;}) {
  const { model, router, layout, linkKey } = props;
  const theme = useStoreSelector(model.store, selectTheme);
  const { href, open, navigate } = router;
  const { variant, select: selectLayout } = layout;
  const layoutControl = () => <MobileLayoutPicker value={variant.value()} onSelect={selectLayout} />;
  const showSearch = (query?: string) => {
    if (query !== undefined) model.search(query);
    navigate(workspacePaths.markets);
    requestAnimationFrame(() => document.getElementById("public-market-search")?.focus());
  };
  return (
    <>
      <header className="topbar public-demo-top">
        <a
          className="brand"
          aria-label="Trading Lab, strona główna"
          href={href(workspacePaths.home)}
          onClick={(e) => open(e, workspacePaths.home)}
        >
          <Wordmark />
        </a>
        <Navigation model={model} router={router} linkKey={linkKey} />
        <InstrumentLookup catalog={catalog} navigate={navigate} searchAll={showSearch} />
        <p>DANE SYNTETYCZNE</p>
        <div className="top-actions public-top-actions">
          <DesktopLayoutPicker value={layoutForViewport(variant.value(), false)} onSelect={selectLayout} />
          <LayoutWidthButton fullWidth={variant.fullWidth()} onToggle={variant.toggleWidth} />
          <IconButton type="button" aria-label="Przełącz motyw" onClick={model.toggleTheme}>
            <NavIcon name={theme === "dark" ? "sun" : "moon"} />
          </IconButton>
        </div>
      </header>
      <MobileTopBarTransform
        layoutControl={layoutControl()}
        ref={layout.headerRef}
        theme={theme}
        onTheme={model.toggleTheme}
        onSearch={() => showSearch()}
      />
    </>);

});
