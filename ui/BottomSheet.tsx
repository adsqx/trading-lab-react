import type { ReactNode, Ref, KeyboardEvent } from "react";


export type SheetHeight = "half" | "near-full" | "full";
export type SheetRadius = "square" | "compact" | "rounded" | "large";

export interface BottomSheetOptions {
  active?: boolean;
  height?: SheetHeight;
  radius?: SheetRadius;
  className?: string;
  label?: string;
  labelledBy?: string;
  header?: ReactNode;
  footer?: ReactNode;
  onDismiss?: () => void;
}

type BottomSheetProps = BottomSheetOptions & {
  inlineClass?: string;
  inlineTabIndex?: number;
  ref?: Ref<HTMLDivElement>;
  onScroll?: () => void;
  body?: "managed" | "custom";
  children: ReactNode;
};

/** A controlled, non-modal surface. The caller owns focus and open state. */
export function BottomSheet(props: BottomSheetProps) {
  const active = () => props.active ?? true;
  const onKeyDown = (event: KeyboardEvent) => {
    if (!active() || !props.onDismiss || event.defaultPrevented || event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    props.onDismiss();
  };
  return <div
    ref={props.ref}
    className={[props.inlineClass, active() ? "bottom-sheet" : undefined, active() ? props.className : undefined].filter(Boolean).join(" ")}
    data-sheet-height={active() ? props.height ?? "near-full" : undefined}
    data-sheet-radius={active() ? props.radius ?? "large" : undefined}
    role={active() ? "region" : undefined}
    aria-label={active() ? props.label : undefined}
    aria-labelledby={active() ? props.labelledBy : undefined}
    tabIndex={active() ? props.onDismiss ? 0 : undefined : props.inlineTabIndex}
    onKeyDown={onKeyDown}
    onScroll={props.onScroll}>
    {active() && props.header != null ? <div className="bottom-sheet-header">{props.header}</div> : null}
    {props.body === "custom" ? props.children : <div className="bottom-sheet-content">{props.children}</div>}
    {active() && props.footer != null ? <div className="bottom-sheet-footer">{props.footer}</div> : null}
  </div>;
}
