import { IconButton, Select, Toggle } from "./controls";
import { isEdgeLayout, type LayoutVariant } from "./layout-variant";

export function LayoutWidthButton(props: {fullWidth: boolean;onToggle: () => void;}) {
  return <IconButton type="button" className="layout-width-button" aria-label="Pełna szerokość panelu" aria-pressed={props.fullWidth}
  title={props.fullWidth ? "Przywróć marginesy boczne" : "Rozciągnij panel do krawędzi"} onClick={props.onToggle}>
   <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
     <rect x="3" y="5" width="18" height="14" rx="3" /><path d={props.fullWidth ? "M5 10v4m14-4v4" : "M8 8v8m8-8v8"} />
   </svg>
 </IconButton>;
}

const layoutOptions = [
["wczesniejszy", "Wcześniejszy"],
["obecny", "Obecny"],
["nastepny", "Następny"]] as
const;

export function DesktopLayoutPicker(props: {value: LayoutVariant;onSelect: (value: LayoutVariant) => void;}) {
  return <>
 <div className="desktop-layout-picker" role="group" aria-label="Układ panelu na komputerze">
   {layoutOptions.map(([value, label]) => <Toggle key={value} type="button" className="layout-variant-button"
      aria-pressed={props.value === value} onClick={() => props.onSelect(value)}>{label}</Toggle>)}
 </div>
 <label className="compact-layout-picker" title="Układ panelu">
   <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
     <rect x="3" y="4" width="18" height="16" rx="3" /><path d="M3 10h18M10 10v10" />
   </svg>
   <Select aria-label="Układ na komputerze" value={props.value} onChange={(event) => props.onSelect(event.currentTarget.value as LayoutVariant)}>
     {layoutOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
   </Select>
 </label>
 </>;
}

export function MobileLayoutPicker(props: {value: LayoutVariant;onSelect: (value: LayoutVariant) => void;}) {
  return <label className="mobile-layout-picker">
   <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor"
    strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
     <rect x="3" y="4" width="18" height="16" rx={isEdgeLayout(props.value) ? "0" : "3"} />
     <path d="M8 10l4 4 4-4" />
   </svg>
   <Select aria-label="Układ panelu" value={props.value}
    onChange={(event) => props.onSelect(event.currentTarget.value as LayoutVariant)}>
     {layoutOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
     <option value="nastepny-z-boksami">Następny z boksami</option>
   </Select>
 </label>;
}
