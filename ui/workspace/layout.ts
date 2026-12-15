import { useEffect, useMemo, useRef } from "react";
import { isEdgeLayout, layoutForViewport, useLayoutVariant, type LayoutVariant } from "../layout-variant";
import { createHeaderMotion } from "../mobile-header-motion";
import type { WorkspaceModel } from "./model";

export function useWorkspaceLayout(model: WorkspaceModel) {
  const variant = useLayoutVariant();
  const mode = () => layoutForViewport(variant.value(), model.s.phone);
  const {setCompact,setPhone,snapshot,sheet} = model;
  const motion = useMemo(() => createHeaderMotion(setCompact), [setCompact]);
  const panel = useRef<HTMLDivElement>(null);
  const header = useRef<HTMLElement>(null);

  function select(value: LayoutVariant) {
    if (model.s.phone && (isEdgeLayout(value) || isEdgeLayout(variant.value()))) motion.snap(false);
    variant.select(value);
  }

  function onScroll() {
    const node=panel.current;
    const {phone}=snapshot();
    if (!node || isEdgeLayout(layoutForViewport(variant.snapshot().value, phone)) || !phone || sheet()) return;
    if (node.scrollTop >= 12 && !motion.desired()) void motion.animate(true, header.current??undefined, node);
    else if (node.scrollTop <= 2 && motion.desired()) void motion.animate(false, header.current??undefined, node);
  }

  useEffect(() => {
    const media = matchMedia("(max-width:620px)");
    const sync = () => {setPhone(media.matches);motion.snap(false);};
    sync();
    media.addEventListener("change",sync);
    return () => {media.removeEventListener("change",sync);motion.clear();};
  },[motion,setPhone]);

  const reset = useMemo(() => () => {
    motion.snap(false);
    panel.current?.scrollTo({top:0,behavior:"instant"});
    window.scrollTo({top:0,behavior:"instant"});
  },[motion]);
  return {variant,mode,select,onScroll,reset,panelRef:panel,headerRef:header};
}

export type WorkspaceLayout = ReturnType<typeof useWorkspaceLayout>;
