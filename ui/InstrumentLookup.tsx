import { Fragment } from "react";
import { itemKey } from "./react/item-key";
import { ActionSurface, Button, IconButton, SearchField } from "./controls";
import { useEffect, useMemo, useRef } from "react";
import { useSignalStore } from "./react/store";
import { catalogQuery, lastQuery } from "./market-queries";
import type { Instrument } from "./market-catalog";
import { marketPath } from "./market-route";

type Props = {
  catalog: Instrument[];
  navigate: (path: string) => void;
  searchAll: (query: string) => void;
};

/** A local, read-only instrument lookup; typing never contacts the exchange. */
export function InstrumentLookup(props: Props) {
  const form=useRef<HTMLFormElement>(null);
  const input=useRef<HTMLInputElement>(null);
  const {store,snapshot:s}=useSignalStore({open:false,lookupText:"",index:0});
  const lookup=useMemo(() => lastQuery(catalogQuery(props.catalog).suggest),[props.catalog]);
  const results=()=>lookup(s.lookupText);
  const dismiss=()=>store.transaction(d=>{d.open=false;d.index=0;});
  const go=(item?:Instrument)=>{
    const query=s.lookupText.trim();
    store.transaction(d=>{d.open=false;d.index=0;d.lookupText="";});
    input.current?.blur();
    if(item)props.navigate(marketPath(item.symbol));else props.searchAll(query);
  };
  useEffect(() => {
    const shortcut=(event:KeyboardEvent)=>{
      if((!event.ctrlKey&&!event.metaKey)||event.key.toLowerCase()!=="k"||!form.current?.getClientRects().length)return;
      event.preventDefault();input.current?.focus();input.current?.select();store.setValue(["open"],true);
    };
    window.addEventListener("keydown",shortcut);
    return () => window.removeEventListener("keydown",shortcut);
  },[store]);
  return <form className="instrument-lookup" role="search" ref={form}
  onBlur={(e) => {if (!e.currentTarget.contains(e.relatedTarget)) dismiss();}}
  onSubmit={(e) => {e.preventDefault();go(results()[s.index]);}}>
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4 4" /></svg>
    <SearchField ref={input} aria-label="Wyszukaj instrument" type="search" role="combobox" autoComplete="off" spellCheck={false}
    aria-expanded={s.open} aria-autocomplete="list" aria-controls="instrument-suggestions"
    aria-activedescendant={s.open && results()[s.index] ? "instrument-option-" + s.index : undefined}
    placeholder="Wyszukaj instrument" maxLength={70} value={s.lookupText}
    onFocus={() => store.setValue(["open"],true)} onClick={() => store.setValue(["open"],true)}
    onChange={(e) => {const value=e.currentTarget.value;store.transaction(d=>{d.index=0;d.lookupText=value;d.open=true;});}}
    onKeyDown={(e) => {
      if (e.key === "Escape") {e.preventDefault();dismiss();input.current?.blur();return;}
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      e.preventDefault();const count = results().length;
      if (!s.open) {store.setValue(["open"],true);return;}
      if (count) store.setValue(["index"],(s.index + (e.key === "ArrowDown" ? 1 : -1) + count) % count);
    }} />
    {s.lookupText ?
    <IconButton type="button" className="lookup-clear" aria-label="Wyczyść wyszukiwanie"
    onMouseDown={(event) => event.preventDefault()}
    onClick={() => {store.transaction(d=>{d.lookupText="";d.index=0;d.open=true;});input.current?.focus();}}>
        <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M5 5l10 10M15 5 5 15" /></svg>
      </IconButton> : null}

    {!s.open && !s.lookupText ? <kbd>Ctrl K</kbd> : null}
    {s.open ?
    <div className="lookup-popover" onMouseDown={(e) => e.preventDefault()}>
        <span className="lookup-caption">{s.lookupText.trim() ? "Wyniki wyszukiwania" : "Instrumenty"}</span>
        <div id="instrument-suggestions" role="listbox" aria-label="Instrumenty">
          {results()?.length ? results()?.map((item, index) => <Fragment key={itemKey(item, index)}>
          <ActionSurface type="button" role="option" id={"instrument-option-" + index} tabIndex={-1}
          aria-selected={index === s.index} onClick={() => go(item)}>
              <b>{item.symbol}</b><span>{item.baseAsset} / {item.quoteAsset}</span>
            </ActionSurface></Fragment>) : <p>Brak pasujących instrumentów</p>}

        </div>
        <Button type="button" className="lookup-all" onClick={() => go()}>Pokaż na liście rynków</Button>
      </div> : null}

  </form>;
}
