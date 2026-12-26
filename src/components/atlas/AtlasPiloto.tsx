import {useEffect,useRef,useState,type ReactNode} from 'react';
import {mountXolotli,type Viewer,type Dataset} from './visor.mjs';

type Props = {
  siteId:string;
  language:string;
  pieceId?:string|null;
  /** Paradas del recorrido en curso, en orden: «Siguiente» avanza por ellas. Vacío sin recorrido. */
  routeIds?:string[];
  baseUrl:string; // Directorio servido por la misma app, por ejemplo /atlas/
  onRequestOpen:(pieceId:string)=>void; // Resolver en MapScreen con la política de acceso existente
  fallback:ReactNode; // Vista anterior si falta el paquete
  loading?:ReactNode;
};

// Probar en una vista opcional dentro de MapScreen. No toma control del reproductor.
export function AtlasPiloto({siteId,language,pieceId,routeIds,baseUrl,onRequestOpen,fallback,loading}:Props){
 const id=siteId.toLowerCase(), lang=language.toLowerCase().split(/[-_]/)[0];
 const host=useRef<HTMLDivElement>(null);
 const view=useRef<Viewer|null>(null);
 const latest=useRef({lang,pieceId,routeIds,onRequestOpen});
 const [status,setStatus]=useState<'loading'|'error'|'ready'>('loading');
 useEffect(()=>{latest.current={lang,pieceId,routeIds,onRequestOpen}},[lang,pieceId,routeIds,onRequestOpen]);
 useEffect(()=>{
  const node=host.current;
  const controller=new AbortController();
  let alive=true;
  setStatus('loading');
  async function start(){
   if(!node||!/^[a-z0-9_]+$/.test(id))throw Error('siteId');
   const base=new URL(baseUrl.replace(/\/?$/,'/'),document.baseURI);
   if(base.origin!==location.origin)throw Error('baseUrl');
   const data=await fetch(new URL(id+'.json',base),{signal:controller.signal});
   if(!data.ok)throw Error('atlas');
   const db:Dataset=await data.json();
   if(!alive)return;
   if(db.sites[id]?.id!==id||!db.sites[id].p?.length)throw Error('site');
   const asset=(key:string)=>{
    const file=key==='logo'?'logo.svg':key===id?id+'.webp':key;
    if(!/^[a-z0-9_-]+\.(svg|webp)$/i.test(file))throw Error('asset');
    return new URL(file,base).href;
   };
   view.current=mountXolotli(node,db,asset,{site:id,piece:latest.current.pieceId||undefined,
    lang:latest.current.lang,fixed:true,route:latest.current.routeIds,onOpen:pid=>latest.current.onRequestOpen(pid)});
   node.shadowRoot?.addEventListener('error',missing,true);
   setStatus('ready');
  }
  const missing=(ev:Event)=>{if(alive && ev.target instanceof HTMLImageElement && ev.target.classList.contains('paper'))setStatus('error')};
  start().catch(()=>{if(alive)setStatus('error')});
  return ()=>{alive=false;controller.abort();node?.shadowRoot?.removeEventListener('error',missing,true);view.current?.destroy();view.current=null};
 },[id,baseUrl]);
 useEffect(()=>{view.current?.setLanguage(lang)},[lang]);
 useEffect(()=>{view.current?.setRoute(routeIds||[])},[routeIds]);
 useEffect(()=>{if(pieceId)view.current?.show(id,pieceId)},[id,pieceId]);
 return <>{status==='error'?fallback:status==='loading'?loading:null}<div ref={host} hidden={status!=='ready'} style={{display:status==='ready'?'block':'none'}}/></>;
}
