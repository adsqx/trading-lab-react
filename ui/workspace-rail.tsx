import { IconButton } from "./controls";
import { useCallback, useEffect, useMemo } from "react";
import { useSignalStore } from "./react/store";
export const workspaceRailWidths = ["wide", "icons"] as const;
export type WorkspaceRailWidth = typeof workspaceRailWidths[number];
const key = "trading-lab-left-rail";
function valid(v: unknown): v is WorkspaceRailWidth {return workspaceRailWidths.some((w) => w === v);}
export function useWorkspaceRail() {
  const {store,snapshot} = useSignalStore<{width:WorkspaceRailWidth}>(() => {
    try {const saved=localStorage.getItem(key);if(valid(saved))return {width:saved};}catch{}
    return {width:"wide"};
  });
  const save = useCallback((width:WorkspaceRailWidth) => {
    if(!valid(width))return;
    store.setValue(["width"],width);
    try {localStorage.setItem(key,width);}catch{}
  },[store]);
  useEffect(() => {
    const sync=(e:StorageEvent)=>{if(e.key===key)store.setValue(["width"],valid(e.newValue)?e.newValue:"wide");};
    window.addEventListener("storage",sync);
    return () => window.removeEventListener("storage",sync);
  },[store]);
  return useMemo(() => ({width:()=>snapshot.width,save}),[snapshot.width,save]);
}
function WorkspaceRailControl(props: {width: WorkspaceRailWidth;select: (v: WorkspaceRailWidth) => void;}) {
  const collapsed = () => props.width === "icons";
  const title = () => collapsed() ? "Rozwiń lewy panel" : "Zwiń lewy panel do ikon";
  return <IconButton type="button" className="workspace-rail-control" title={title()} aria-label="Tylko ikony w lewym panelu"
  aria-pressed={collapsed()} onClick={() => props.select(collapsed() ? "wide" : "icons")}>
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="2" /><path d={collapsed() ? "M8 5v14m4-10 3 3-3 3" : "M10 5v14m6-10-3 3 3 3"} /></svg>
  </IconButton>;
}

export function WorkspaceRailHead(props: {width: WorkspaceRailWidth;select: (v: WorkspaceRailWidth) => void;}) {
  return <div className="workspace-rail-head">
    <div className="workspace-rail-brand">
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round">
        <path d="m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5" />
      </svg>
      <strong>Twoja przestrzeń</strong>
    </div>
    <WorkspaceRailControl width={props.width} select={props.select} />
  </div>;
}

export function RailSymbol(props: {symbol: string;}) {
  const pair = () => /^(.+)(USDT|USDC)$/.exec(props.symbol);
  const asset = () => pair()?.[1] ?? props.symbol;
  const mark = () => {
    switch (asset()) {
      case "BTC":return <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#ee901d" /><path transform="rotate(13 12 12)" fill="#fff" fillRule="evenodd" d="M7 6h2V4h1.7v2h1.5V4H14v2.1c4.4.7 4.2 4.4 2.2 5.3 2.9.9 2.5 5.9-2.2 6.4V20h-1.8v-2h-1.5v2H9v-2H6.5l.5-2h1.4V8H7zm4 2v3c4.7.3 4.9-3.3 0-3zm0 4.7v3.2c5.8.4 5.9-3.6 0-3.2Z" /></svg>;
      case "ETH":return <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#6078d7" /><path fill="#fff" d="M12 3 6.6 12 12 15.1l5.4-3.1zM6.6 13l5.4 7.7 5.4-7.7-5.4 3.2z" /><path fill="#2f4494" opacity=".42" d="M12 3v12.1l5.4-3.1zM12 16.2v4.5l5.4-7.7z" /></svg>;
      case "SOL":return <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#15151c" /><path fill="#38dfb3" d="M7.5 6.5h11L16 9H5z" /><path fill="#7fa7ec" d="M5 10.7h11l2.5 2.5h-11z" /><path fill="#bc7cf5" d="M7.5 15h11L16 17.5H5z" /></svg>;
      default:return Array.from(asset())[0];
    }
  };
  return <><span className="workspace-rail-coin" aria-hidden="true">{mark()}</span>
    <span>{asset()}<span className="rail-quote">{pair()?.[2] ? " / " + pair()![2] : ""}</span></span></>;
}
export function RailMore() {
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round"><path d="M4 12h15m-6-6 6 6-6 6" /></svg>;
}
