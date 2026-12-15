import { Button, IconButton, Toggle } from "./controls";
import { useEffect, useRef, type PointerEvent, type KeyboardEvent } from "react";
import { useSignalStore } from "./react/store";
import type {ChartDriver,ChartInfo,ChartOutput} from "./chart-runtime";
import {createWorkerDriver,workerCanvasAvailable} from "./chart-driver";
import type {ChartPalette} from "./chart-canvas";
import type {Gesture, ViewCheckpoint} from "./chart-viewport";
import {exact,chartClock} from "./chart-layout";
import {type ChartInterval} from "./market-stream";

type ChartMode = "worker" | "main";
const fields=[["O","open"],["H","high"],["L","low"],["C","close"],["Wol.","volume"]] as const;
const keyboard:Record<string,Gesture>={
  ArrowLeft:{action:"step",by:-1},ArrowRight:{action:"step",by:1},
  "+":{action:"zoom",factor:1.3},"=":{action:"zoom",factor:1.3},"-":{action:"zoom",factor:1/1.3},
  Escape:{action:"escape"},Home:{action:"reset"},Enter:{action:"place"},Delete:{action:"undo"},
};
export function WorkerChart(props:{
  series:{symbol:string;interval:ChartInterval};tall?:boolean;theme:string;
}){
  const configNode=useRef<HTMLDivElement>(null);
  const surface=useRef<HTMLCanvasElement>(null);
  const {store,snapshot:{info,mode}}=useSignalStore<{info:ChartInfo;mode:ChartMode | null}>(() => ({
    mode:workerCanvasAvailable()?"worker":"main",
    info:{drawing:false,pending:false,lines:0,history:false,count:0,zoom:1},
  }));
  const current=info.selected??info.active;
  const {symbol,interval}=props.series;
  const driver=useRef<ChartDriver | undefined>(undefined);
  const checkpoint=useRef<ViewCheckpoint | undefined>(undefined);
  const restoreFocus=useRef(false);
  const gesture=(value:Gesture)=>driver.current?.send({kind:"gesture",value});
  const drag=useRef<{id:number;x:number;y:number;last:number;moved:boolean}|undefined>(undefined);
    const pointer=(e:PointerEvent,action:"select"|"move")=>{
      const rect=e.currentTarget.getBoundingClientRect();
      gesture({action,x:e.clientX-rect.left,y:e.clientY-rect.top});
    };
    function down(e:PointerEvent){
      if(!e.isPrimary||e.button!==0)return;
      drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,moved:false};
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    function move(e:PointerEvent){
      if(!e.isPrimary)return;
      if(!drag.current){if(e.pointerType==="mouse")pointer(e,"move");return;}
      if(drag.current.id!==e.pointerId)return;
      if(!drag.current.moved&&Math.hypot(e.clientX-drag.current.x,e.clientY-drag.current.y)<5)return;
      drag.current.moved=true;
      if(info.drawing)pointer(e,"move");
      else gesture({action:"pan",delta:e.clientX-drag.current.last});
      drag.current.last=e.clientX;
    }
    function up(e:PointerEvent){
      if(!drag.current||drag.current.id!==e.pointerId)return;
      if(!drag.current.moved||info.drawing)pointer(e,"select");
      drag.current=undefined;
    }
    function key(e:KeyboardEvent){
      if(e.altKey||e.ctrlKey||e.metaKey||!Object.hasOwn(keyboard,e.key))return;
      if(e.key==="Escape"&&!info.selected&&!info.drawing)return;
      e.preventDefault();e.stopPropagation();gesture(keyboard[e.key]);
    }
  useEffect(() => {
      const canvasNode=surface.current;
      const configElement=configNode.current;
      if(!canvasNode||!configElement||!mode)return;
      const canvas=canvasNode,config=configElement;
      let observer: ResizeObserver | undefined;
      let configObserver: MutationObserver | undefined;
      let disposed = false;
      let local: ChartDriver | undefined;

      function wheel(event: WheelEvent) {
        // Leave normal wheel/touch scrolling to the dashboard.
        if (!event.shiftKey || !event.deltaY) return;
        event.preventDefault();
        gesture({action:"zoom", x:event.clientX - canvas.getBoundingClientRect().left,
          factor:event.deltaY > 0 ? 1/1.2 : 1.2});
      }

      function receive(message: ChartOutput) {
        if (disposed) return;
        if (message.kind === "fatal") {
          restoreFocus.current = document.activeElement === canvas;
          store.setValue(["mode"],mode==="worker"?"main":null);
          return;
        }
        checkpoint.current = message.checkpoint ?? checkpoint.current;
        store.setValue(["info"],message.info);
      }

      function sendConfig() {
        if (disposed) return;
        const css = getComputedStyle(canvas);
        const style = (key: string) => css.getPropertyValue("--" + key).trim();
        const palette: ChartPalette = {
          muted:style("muted"), ink:style("ink"), accent:style("accent"),
          negative:style("negative"), positive:style("positive"), rail:style("rail"),
          border:style("border"),
        };
        const width = canvas.clientWidth, height = canvas.clientHeight;
        if (width > 0 && height > 0) local?.send({kind:"config", size:{
          width, height, tall:config.dataset.tall === "true", dpr:Math.min(3, devicePixelRatio || 1),
        }, palette});
      }

      async function start() {
        if (mode === "worker") {
          local = createWorkerDriver(canvas, {symbol,interval}, receive);
        } else {
          if (restoreFocus.current) canvas.focus({preventScroll:true});
          const {createChartRuntime} = await import("./chart-runtime");
          if (disposed) return;
          const context = canvas.getContext("2d");
          if (!context) return receive({kind:"fatal"});
          local = createChartRuntime(context, {symbol,interval}, receive, checkpoint.current);
        }
        driver.current = local;
        if (typeof ResizeObserver !== "undefined") {
          observer = new ResizeObserver(sendConfig);
          observer.observe(canvas);
        }
        configObserver = new MutationObserver(sendConfig);
        configObserver.observe(config, {attributes:true, attributeFilter:["data-theme","data-tall"]});
        window.addEventListener("resize", sendConfig);
        canvas.addEventListener("wheel", wheel, {passive:false});
        sendConfig();
      }
      void start().catch(() => receive({kind:"fatal"}));
      return () => {
        disposed = true;
        drag.current=undefined;
        if(driver.current===local)driver.current=undefined;
        local?.dispose();
        observer?.disconnect();
        configObserver?.disconnect();
        window.removeEventListener("resize",sendConfig);
        canvas.removeEventListener("wheel",wheel);
      };
  },[mode,symbol,interval,store]);

  return <div className="chart-workbench" data-tall={String(!!props.tall)} data-theme={props.theme} ref={configNode}>
    {mode===null?<p role="status" className="chart-failed">Nie udało się uruchomić wykresu. Przeglądarka nie udostępnia działającej powierzchni Canvas 2D.</p>:<>
      <div className="chart-readout">
        <time>{current?chartClock(current!.time,interval):"—"}</time>
        <dl className="candle-legend" aria-label={info.selected?"Wybrana świeca":"Ostatnia świeca"}>
          {fields.map(([label,key])=><div key={key}><dt>{label}</dt><dd>{exact(current?.[key])}</dd></div>)}
        </dl>
      </div>
      <div className="canvas-plot">
        <canvas key={mode} data-renderer={mode} className="chart worker-chart" role="application" tabIndex={0}
          aria-label={"Wykres świec "+symbol+", "+interval+". Strzałki wybierają świecę, plus i minus zmieniają skalę. Enter ustawia punkt linii. Home wraca do bieżącej ceny."}
          data-visible-bars={info.count} data-history={String(info.history)} data-line-count={info.lines}
          ref={surface} onPointerDown={down} onPointerMove={move} onPointerUp={up}
          onPointerCancel={()=>{drag.current=undefined;gesture({action:"leave"});}}
          onPointerLeave={()=>{if(!drag.current)gesture({action:"leave"});}} onKeyDown={key}/>
        {!info.active&&<div className="canvas-placeholder">Przygotowuję wykres…</div>}
      </div>
      <div className="chart-tools" role="group" aria-label="Narzędzia wykresu">
        <IconButton type="button" aria-label="Oddal wykres" disabled={info.zoom<=.25} onClick={()=>gesture({action:"zoom",factor:1/1.3})}>−</IconButton>
        <IconButton type="button" aria-label="Przybliż wykres" disabled={info.zoom>=5} onClick={()=>gesture({action:"zoom",factor:1.3})}>+</IconButton>
        <Toggle type="button" aria-pressed={info.drawing} onClick={()=>gesture({action:"draw"})}>Linia</Toggle>
        <Button type="button" disabled={!info.pending&&!info.lines} aria-label="Cofnij linię" onClick={()=>gesture({action:"undo"})}>Cofnij</Button>
        {info.lines>1&&<Button type="button" onClick={()=>gesture({action:"clear"})}>Wyczyść</Button>}
        <Button type="button" className="chart-return" aria-label="Przywróć widok wykresu" onClick={()=>gesture({action:"reset"})}>{info.history?"Do teraz":"Reset"}</Button>
      </div>
      {info.drawing&&<p className="chart-draw-hint" role="status">{info.pending?"Wskaż koniec linii.":"Wskaż początek i koniec linii."}</p>}
      <div className="market-strip candle-live"><span>Symulacja · {interval}</span><span>Dane syntetyczne</span></div>
    </>}
  </div>;
}
