import type { ComponentPropsWithRef, JSX } from "react";
type Native<Tag extends keyof JSX.IntrinsicElements> = ComponentPropsWithRef<Tag>;
type ButtonProps = Native<"button">;

/** One interactive element per control. Spread native props to retain submit
 * semantics, React native props, event targets, labels and refs. */
export function Button(props: ButtonProps) {
  return <button {...props} data-ui-control="button" />;
}
export function IconButton(props: ButtonProps) {
  return <button {...props} data-ui-control="icon" />;
}
export function Toggle(props: ButtonProps) {
  return <button {...props} data-ui-control="toggle" />;
}
/** Specialized surfaces such as carousel hit targets are not text pills. */
export function ActionSurface(props: ButtonProps) {
  return <button {...props} data-ui-control="surface" />;
}
export function SearchField(props: Native<"input">) {
  return <input {...props} type="search" data-ui-control="search" />;
}
export function Input(props: Native<"input">) {
  return <input {...props} data-ui-control="input" />;
}
export function Select(props: Native<"select">) {
  return <select {...props} data-ui-control="select" />;
}
export function ActionLink(props: Native<"a">) {
  return <a {...props} data-ui-control="link" />;
}
