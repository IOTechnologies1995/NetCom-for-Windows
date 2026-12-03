import React,{useEffect,useRef} from 'react';
import type {BrowserTab} from '../types/browser';
export function NativePage({tab,visible,onUpdate}:{tab:BrowserTab;visible:boolean;onUpdate:(patch:Partial<BrowserTab>,navigated?:boolean)=>void}){
 const host=useRef<HTMLDivElement>(null),view=useRef<any>(null),latest=useRef(onUpdate),key=useRef(0),current=useRef('');
 latest.current=onUpdate;
 useEffect(()=>()=>{view.current?.remove();view.current=null},[]);
 useEffect(()=>{if(!/^https?:/i.test(tab.url)){view.current?.blur();view.current?.remove();view.current=null;current.current='';return;}let v=view.current;
 if(!v){v=document.createElement('webview');view.current=v;v.setAttribute('partition','persist:netcom-web');v.style.cssText='display:flex;width:100%;height:100%;position:absolute;inset:0';
 v.addEventListener('media-started-playing',()=>latest.current({audible:true}));
 v.addEventListener('media-paused',()=>latest.current({audible:false}));
 v.addEventListener('did-start-loading',()=>latest.current({isLoading:true,error:null,audible:false}));
 v.addEventListener('did-stop-loading',()=>latest.current({isLoading:false}));
 v.addEventListener('page-title-updated',(e:any)=>latest.current({title:e.title}));
 for(const name of ['did-navigate','did-navigate-in-page'])v.addEventListener(name,(e:any)=>{if(e.isMainFrame===false)return;current.current=e.url;latest.current({url:e.url},true)});
 v.addEventListener('did-fail-load',(e:any)=>{if(e.isMainFrame&&e.errorCode!==-3)latest.current({error:e.errorDescription,isLoading:false})});
 key.current=tab.lastReloadKey;v.src=tab.url;host.current?.append(v);return}
 if(key.current!==tab.lastReloadKey){key.current=tab.lastReloadKey;try{if(current.current===tab.url)v.reload();else v.loadURL(tab.url).catch(()=>{})}catch{v.src=tab.url}}
 },[tab.url,tab.lastReloadKey]);
 useEffect(()=>{const timer=window.setInterval(()=>{const v=view.current;if(!v)return;try{const audible=v.isCurrentlyAudible();latest.current({audible})}catch{}},1000);return()=>window.clearInterval(timer)},[]);
 useEffect(()=>{if(!visible)view.current?.blur()},[visible]);
 return <div className={visible?'nc-enter':''} ref={host} style={{position:'absolute',inset:0,display:visible?'flex':'none',background:'white'}}/>;
}