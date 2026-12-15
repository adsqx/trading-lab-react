import type { ReactNode, Ref } from "react";
import { Button, IconButton } from "./controls";
import { NavIcon } from "./NavIcon";


export type MobileTopBarProps = {onSearch: () => void;onTheme: () => void;theme: "dark" | "light";className?: string;layoutControl?: ReactNode;ref?: Ref<HTMLElement>;};
export function MobileTopBar(props: MobileTopBarProps) {
  return <header ref={props.ref} className={props.className ? "mobile-topbar " + props.className : "mobile-topbar"}>
  <Button type="button" className="mobile-search-trigger" aria-label="Wyszukaj instrument" onClick={() => props.onSearch()}>
   <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4 4" /></svg>
   <span>Wyszukaj instrument</span>
  </Button>
  {props.layoutControl}
  <IconButton type="button" className="mobile-theme" aria-label="Przełącz motyw" onClick={() => props.onTheme()}><NavIcon name={props.theme === "dark" ? "sun" : "moon"} /></IconButton>
 </header>;
}
