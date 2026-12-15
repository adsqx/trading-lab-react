import type { ReactNode, RefObject } from "react";
import { useEffect, useRef } from "react";
import { trackRoundedDock, trackDesktopOverflow } from "./rounded-dock";

import { BottomSheet, type BottomSheetOptions } from "./BottomSheet";
import { isEdgeLayout, type LayoutVariant } from "./layout-variant";
import type { WorkspaceRailWidth } from "./workspace-rail";
import type { CardRadius } from "./PanelCard";
import { WorkspaceRouteHeader, type WorkspaceHeadingData } from "./WorkspacePageHeader";

type AppShellProps = {
  theme: "dark" | "light";
  workspaceHeading?: WorkspaceHeadingData;
  fullWidth?: boolean;
  leftRail?: WorkspaceRailWidth;
  uiLayout?: LayoutVariant;
  route?: string;
  view?: string;
  compactHeader?: boolean;
  phone?: boolean;
  className?: string;
  radius?: CardRadius | "large";
  header?: ReactNode;
  backdrop?: ReactNode;
  navigation?: ReactNode;
  sheet?: BottomSheetOptions;
  panelRef?: RefObject<HTMLDivElement | null>;
  onScroll?: () => void;
  children: ReactNode;
};

/** Shared desktop frame and mobile scrolling panel; no routing or store dependency. */
export function AppShell(props: AppShellProps) {
  const shell=useRef<HTMLDivElement>(null);
  const localPanel=useRef<HTMLDivElement>(null);
  const panel=props.panelRef??localPanel;
  const frame=useRef<HTMLDivElement>(null);
  const layer=useRef<HTMLDivElement>(null);
  useEffect(() => {
    if(!shell.current||!panel.current)return;
    const untrackDock=trackRoundedDock(shell.current,panel.current);
    const untrackOverflow=frame.current&&layer.current?trackDesktopOverflow(shell.current,frame.current,panel.current,layer.current):undefined;
    return () => {untrackDock();untrackOverflow?.();};
  },[panel]);
  return <div ref={shell}
  className={props.className ? "shell " + props.className : "shell"}
  data-route={props.route}
  data-left-rail={props.leftRail}
  data-theme={props.theme}
  data-desktop-width={!props.phone && props.fullWidth ? "full" : undefined}
  data-ui-layout={props.uiLayout === "wczesniejszy" ? "wczesniejszy" : "obecny"}
  data-layout-surface={isEdgeLayout(props.uiLayout) ? "edge-to-edge" : undefined}
  data-mobile-cards={props.phone && props.uiLayout === "nastepny-z-boksami" ? true : undefined}
  data-mobile={props.view}
  data-header={props.compactHeader ? "compact" : "expanded"}
  data-shell-radius={props.radius}>
    {props.backdrop}
    {props.header}
    <div className="workspace-page-frame" ref={frame}>
    <div className="desktop-sheet-layer" aria-hidden="true" ref={layer}><div className="desktop-sheet-surface" /></div>
    <div className="desktop-content-window">
    <BottomSheet
          active={props.sheet?.active ?? false}
          className={props.sheet?.className}
          height={props.sheet?.height}
          radius={props.sheet?.radius}
          label={props.sheet?.label}
          labelledBy={props.sheet?.labelledBy}
          header={props.sheet?.header}
          footer={props.sheet?.footer}
          onDismiss={props.sheet?.onDismiss}
          inlineClass="layout"
          inlineTabIndex={props.phone ? 0 : undefined}
          ref={panel}
          onScroll={props.onScroll}
          body="custom">
      {props.workspaceHeading && <WorkspaceRouteHeader {...props.workspaceHeading} />}
      {props.children}
    </BottomSheet>
    </div>
    </div>
    {props.navigation}
  </div>;
}
