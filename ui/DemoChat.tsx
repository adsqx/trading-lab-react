import { useEffect, useRef } from "react";
import { ChatMaker, MessageField, type ChatMakerHandle } from "@adsq/chat-maker-react";
import { useSignalStore } from "./react/store";
import { Button, Input } from "./controls";
import { explain, prompts } from "./guide";
import "./demo-chat.css";

const intro = {id:"welcome",role:"assistant",complete:true,content:"Jak działa wykres, arkusz lub skaner? Wybierz temat albo wpisz pytanie."};
const initialMessages=[intro];

export default function DemoChat() {
  const {store,snapshot}=useSignalStore({draft:"",busy:false});
  const list=useRef<HTMLDivElement>(null);
  const input=useRef<HTMLInputElement>(null);
  const chat=useRef<ChatMakerHandle>(null);
  const timer=useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const turn=useRef(0);
  useEffect(() => () => clearTimeout(timer.current),[]);

  function reset() {
    clearTimeout(timer.current);
    store.replace({draft:"",busy:false});
    chat.current?.setMessages(initialMessages);
    input.current?.focus();
  }
  function ask(value:string) {
    const text=value.trim().slice(0,200);
    const controller=chat.current;
    if(!text||store.getSnapshot().busy||!controller)return;
    store.replace({draft:"",busy:true});
    const id=String(++turn.current);
    if(controller.getMessages().length>=21)controller.setMessages(controller.getMessages().slice(-18));
    controller.feed({id:"q"+id,role:"user",content:text,complete:true});
    const reply=explain(text);
    const chunks=matchMedia("(prefers-reduced-motion: reduce)").matches?[reply]:reply.match(/[\s\S]{1,14}/gu)!;
    let index=0;
    function write() {
      const currentList=list.current;
      if(!currentList||chat.current!==controller)return;
      const content=chunks[index++];
      const complete=index===chunks.length;
      const follow=index===1||currentList.scrollHeight-currentList.clientHeight-currentList.scrollTop<35;
      controller?.feed({id:"a"+id,role:"assistant",content,complete});
      if(follow) requestAnimationFrame(() => {if(list.current===currentList)currentList.scrollTop=currentList.scrollHeight;});
      if(complete)store.setValue(["busy"],false);
      else timer.current=setTimeout(write,36);
    }
    write();
  }
  return <section className="demo-guide" aria-label="Lokalny przewodnik">
    <div className="guide-head"><strong>Przewodnik po rynku</strong>
      <Button type="button" onClick={reset}>Wyczyść</Button></div>
    <div className="guide-thread" role="log" aria-label="Wiadomości" aria-busy={snapshot.busy} ref={list}>
      <ChatMaker initialMessages={initialMessages} ref={chat}>
        {row=>row.role==="user"?<span>{row.content}</span>:<MessageField message={row} path="content" className="guide-answer" />}
      </ChatMaker>
    </div>
    <div className="guide-prompts">{prompts.map(text=><Button key={text} type="button" disabled={snapshot.busy} onClick={()=>ask(text)}>{text}</Button>)}</div>
    <form onSubmit={event=>{event.preventDefault();ask(input.current?.value??"");}}>
      <Input type="text" autoComplete="off" ref={input} value={snapshot.draft} maxLength={200} aria-label="Pytanie do przewodnika" placeholder="Zapytaj np. o spread" onChange={event=>store.setValue(["draft"],event.currentTarget.value)} />
      <Button type="submit" disabled={!snapshot.draft.trim()||snapshot.busy}>Wyślij</Button>
    </form>
    <small>Symulacja bez AI. Pytania zostają w tej karcie do wyjścia z czatu.</small>
  </section>;
}
