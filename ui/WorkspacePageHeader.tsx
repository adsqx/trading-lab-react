import type { ReactNode } from "react";
import type { WorkspaceHeadingData } from "./workspace-heading-copy";

export function WorkspaceRouteHeader(props: WorkspaceHeadingData & { children?: ReactNode }) {
  return <div className="workspace-heading">
    <section className="intro workspace-page-header" aria-labelledby={props.id}>
      <span className="eyebrow">{props.eyebrow}</span>
      <h1 id={props.id} tabIndex={-1}>{props.title}</h1>
      <p>{props.description}</p>
      {props.children}
    </section>
  </div>;
}
