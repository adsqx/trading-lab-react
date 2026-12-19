import { useCallback, useEffect, useMemo, useRef } from "react";
import { isEdgeLayout, layoutForViewport, useLayoutVariant, type LayoutVariant } from "../layout-variant";
import { createHeaderMotion } from "../mobile-header-motion";
import type { WorkspaceModel } from "./model";

export function useWorkspaceLayout(model: WorkspaceModel) {
  const variant = useLayoutVariant();
  const {setCompact,setPhone,snapshot,sheet} = model;
  const motion = useMemo(() => createHeaderMotion(setCompact), [setCompact]);
  const panel = useRef<HTMLDivElement>(null);
  const header = useRef<HTMLElement>(null);

  const select = useCallback((value: LayoutVariant) => {
    if (snapshot().phone && (isEdgeLayout(value) || isEdgeLayout(variant.snapshot().value))) motion.snap(false);
    variant.select(value);
  },[motion,snapshot,variant]);

  const onScroll = useCallback(() => {
    const node=panel.current;
    const {phone}=snapshot();
    if (!node || isEdgeLayout(layoutForViewport(variant.snapshot().value, phone)) || !phone || sheet()) return;
    if (node.scrollTop >= 12 && !motion.desired()) void motion.animate(true, header.current??undefined, node);
    else if (node.scrollTop <= 2 && motion.desired()) void motion.animate(false, header.current??undefined, node);
  },[motion,sheet,snapshot,variant]);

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
  },[motion]);
  return useMemo(() => ({variant,select,onScroll,reset,scrollRef:panel,headerRef:header}),
    [variant,select,onScroll,reset]);
}

export type WorkspaceLayout = ReturnType<typeof useWorkspaceLayout>;
