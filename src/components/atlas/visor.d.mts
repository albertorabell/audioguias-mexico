export interface Dataset {langs:string[];sites: Record<string,{ id:string; p: {id:string}[] }>;rooms:unknown;upper:unknown}
export type Viewer = {destroy:()=>void;setLanguage:(code:string)=>void;show:(site:string,id?:string)=>void;setRoute:(ids:string[])=>void}
export function mountXolotli(host:HTMLElement,db:Dataset,asset:(key:string)=>string,options?:{site?:string;piece?:string;lang?:string;fixed?:boolean;route?:string[];onOpen?:(pieceId:string)=>void}):Viewer;
export function searchIndex(site:Dataset['sites'][string]):unknown[];
export function findStops(index:unknown[],query:string):number[];
export const translations:Record<string,string>;
