'use client';
import {useEffect} from "react";
import {apiBase} from "../lib/api";
import {flushOperations} from "../lib/offline";
export default function OfflineSyncBootstrap(){
  useEffect(()=>{
    const flush=()=>{ void flushOperations(apiBase()).catch(()=>{}); };
    window.addEventListener("online",flush);
    const handler=(e:MessageEvent)=>{if(e.data?.type === "LYCEUM_FLUSH_OFFLINE") flush();};
    navigator.serviceWorker?.addEventListener("message",handler);
    flush();
    return()=>{window.removeEventListener("online",flush); navigator.serviceWorker?.removeEventListener("message",handler);};
  },[]);
  return null;
}
