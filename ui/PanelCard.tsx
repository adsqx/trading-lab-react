import type { ReactNode } from "react";


export type CardRadius = "square" | "compact" | "rounded" | "pill";

export function PanelCard(props: {className?: string;radius?: CardRadius;id?: string;label?: string;tabIndex?: number;children: ReactNode;}) {
  return <section className={props.className ? "card " + props.className : "card"} data-radius={props.radius}
  id={props.id} aria-label={props.label} tabIndex={props.tabIndex}>{props.children}</section>;
}
