import type { ReactNode, RefObject } from "react";

import { BottomSheet, type BottomSheetOptions } from "./BottomSheet";
import { isEdgeLayout, type LayoutVariant } from "./layout-variant";
import type { WorkspaceRailWidth } from "./workspace-rail";
import type { CardRadius } from "./PanelCard";
import { WorkspaceRouteHeader } from "./WorkspacePageHeader";
import type { WorkspaceHeadingData } from "./workspace-heading-copy";

type AppShellProps = {
  theme: "dark" | "light";
  workspaceHeading: WorkspaceHeadingData;
  left: ReactNode;
  context: ReactNode;
  headingAction?: ReactNode;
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
  navigation?: ReactNode;
  sheet?: BottomSheetOptions;
  scrollRef?: RefObject<HTMLDivElement | null>;
  onScroll?: () => void;
  children: ReactNode;
};

/** Navigation, viewport, title and context stay mounted; routes supply widgets and data. */
export function AppShell(props: AppShellProps) {
  return <div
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
    {props.header}
    <div className="workspace-page-frame">
      <BottomSheet
        active={props.sheet?.active ?? false}
        className={props.sheet?.className}
        height={props.sheet?.height}
        radius={props.sheet?.radius}
        labelledBy={props.workspaceHeading.id}
        footer={props.sheet?.footer}
        onDismiss={props.sheet?.onDismiss}
        inlineClass="layout workspace-panel"
        body="custom">
        {props.left}
        <div className="workspace-scroll" tabIndex={0} role="region" aria-label="Obszar roboczy Trading Lab"
          ref={props.scrollRef} onScroll={props.onScroll}>
          <div className="workspace-grid" data-context>
            <WorkspaceRouteHeader {...props.workspaceHeading}>{props.headingAction}</WorkspaceRouteHeader>
            <main className="content workspace-main" aria-labelledby={props.workspaceHeading.id}>
              {props.children}
            </main>
            <aside className="right workspace-context" data-mobile-visible aria-label="Kontekst rynku">
              {props.context}
            </aside>
          </div>
        </div>
      </BottomSheet>
    </div>
    {props.navigation}
  </div>;
}
