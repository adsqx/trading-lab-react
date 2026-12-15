import { Fragment } from "react";
import type { ReactNode } from "react";
import { itemKey } from "./react/item-key";
import { Toggle } from "./controls";


export type Segment<T extends string> = {
  value: T;
  label: string;
};

type Props<T extends string> = {
  options: readonly Segment<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  variant?: "seg" | "chart-toolbar";
  className?: string;
  isDisabled?: (value: T) => boolean;
  children?: ReactNode;
};

/** Controlled buttons: the caller keeps the selection and handles its effects. */
export function SegmentedControl<T extends string>(props: Props<T>) {
  const appearance = () => props.variant ?? "seg";
  return <div
    className={props.className ? appearance() + " " + props.className : appearance()}
    role="group"
    aria-label={props.label}>
    {props.options?.map((option, index) => <Fragment key={itemKey(option, index)}><Toggle
        type="button"

        aria-pressed={props.value === option.value}
        disabled={props.isDisabled?.(option.value)}
        onClick={() => props.onChange(option.value)} className={[appearance() === "seg" && props.value === option.value ? "selected" : ""].filter(Boolean).join(" ")}>
      {option.label}
    </Toggle></Fragment>)}
    {props.children}
  </div>;
}
