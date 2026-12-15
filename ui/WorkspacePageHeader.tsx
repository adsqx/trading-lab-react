import type { ReactNode } from "react";

import "./workspace-heading.css";

/** Shared semantics and typography; the route provides the copy and optional detail. */
export function WorkspacePageHeader(props: {
  id: string;
  eyebrow: string;
  title: ReactNode;
  description?: string;
  className?: string;
  descriptionReference?: string;
  children?: ReactNode;
}) {
  return <section className={"intro workspace-page-header" + (props.className ? " " + props.className : "")} aria-labelledby={props.id}>
    <span className="eyebrow">{props.eyebrow}</span>
    <h1 id={props.id} tabIndex={-1}>{props.title}</h1>
    {props.descriptionReference ? (
      <div className="workspace-heading-description">
        <p aria-hidden="true" className="workspace-heading-reference">{props.descriptionReference}</p>
        {props.description&&<p className="workspace-heading-copy">{props.description}</p>}
      </div>
    ) : props.description&&<p>{props.description}</p>}
    {props.children}
  </section>;
}


/** The same-level pages share this title and slot. The reference line
 * reserves the original Markets title height, including when a description wraps. */
export type WorkspaceHeadingData = {
  id: string;title: string;description?: string;expanded: boolean;referenceDescription: string;
};
export function WorkspaceRouteHeader(props: WorkspaceHeadingData) {
  return <div className={(props.expanded ? "markets-scene" : "markets-classic-heading") + " workspace-heading"}>
    <WorkspacePageHeader id={props.id} title={props.title} eyebrow="SYMULACJA RYNKU"
    description={props.description} descriptionReference={props.referenceDescription}
    className={(props.expanded ? "markets-legacy-copy" : "market-intro") + " market-directory-heading"} />
  </div>;
}
