'use client';
import {createContext,useCallback,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
import {useSession} from '../accounts/Session';
import {combine,validAttempt,type Attempt} from './model';
import {study} from './protocol';

type RecordInput=Omit<Attempt,'id'|'at'>;
type Store={events:Attempt[];status:string;enabled:boolean;ready:boolean;canSync:boolean;
  record:(a:RecordInput)=>void; removeCopies:()=>Promise<string>;toggle:()=>void;refresh:()=>void};
const Context=createContext<Store|null>(null);
export function useChecks(){return useContext(Context)!}


export function ChecksProvider({children}:{children:ReactNode}){
  const {user,checking,unavailable}=useSession();
  const owner=user?.username;
  const scope=checking||unavailable?'':owner?'account:'+owner:'guest';
  const canSync=!!owner&&user?.role==='student';
  const prefix='lyceum_checks_v1:'+scope+':';
  const [snapshot,set]=useState({scope:'',events:[] as Attempt[],status:'',enabled:false});
  const run=useRef<()=>void>(()=>{});
  const [volatile,mark]=useState('');
  function active(){return canSync && localStorage.getItem(prefix+'sync')==='on'}
  const read=useCallback(()=>{
    const rows:Attempt[]=[];
    for(let i=0;i<localStorage.length;i++){
      const k=localStorage.key(i);
      if(!k?.startsWith(prefix+'event:'))continue;
      const value=JSON.parse(localStorage.getItem(k)||'null');
      if(!validAttempt(value)||k!==prefix+'event:'+value.id)throw new Error('Invalid local record');
      rows.push(value);
    }
    return combine(rows);
  },[prefix]);

  useEffect(()=>{
    if(!scope){run.current=()=>{};return}
    let stopped=false,running=false,again=false;
    const show=(status:string)=>{
      if(stopped)return;
      try{set({scope,events:read(),enabled:active(),status})}
      catch{set({scope,enabled:false,events:[],status:'Storage unavailable. Check this browser.'})}
    };
    function storeCopy(a:Attempt){
      const key=prefix+'event:'+a.id;
      const old=localStorage.getItem(key);
      if(old===null)localStorage.setItem(key,JSON.stringify(a));
      else combine([JSON.parse(old)],[a]);
    }
    const current=()=>!stopped&&active();
    async function sync(){
      if(stopped)return;
      if(running){again=true;return}
      running=true;
      try{
        if(!owner||!active()){show('This browser only');return}
        if(!navigator.onLine){show('Offline · saved on device');return}
        show('Checking cloud…');
        const pull=()=>study<{checks:Attempt[];operations:number}>(owner,'pull');
        const initial=await pull();
        let remote=initial.checks;
        if(!current())return;
        const local=read();
        const merged=combine(local,remote);
        const known=new Set(remote.map(a=>a.id));
        const missing=local.filter(a=>!known.has(a.id));
        // Never silently evict old work from a full server operation log.
        if(missing.length && initial.operations+missing.length>4900)throw new Error('Check history full. Sync paused.');
        for(const a of remote)if(validAttempt(a))storeCopy(a);
        if(missing.length){
          show('Saving '+missing.length+' check(s)…');
          for(const attempt of missing){
            if(!current())return;
            await study(owner,'append',{attempt});
          }
          if(!current())return;
          remote=(await pull()).checks;
          if(!current())return;
          const confirmed=new Set(remote.map(a=>a.id));
          combine(merged,remote);
          if(!merged.every(a=>confirmed.has(a.id)))throw new Error('Some changes need a retry.');
          for(const a of remote)if(validAttempt(a))storeCopy(a);
        }
        if(current())show(again?'Saving…':'Saved to account');
      }catch(e){
        if(!stopped)show(e instanceof Error&&e.message.includes('Sync paused')?e.message:'Not synced · retry when connected');
      }finally{
        running=false;
        if(again&&!stopped){again=false;void sync()}
      }
    }
    function refresh(){void sync()}
    function onStorage(e:StorageEvent){
      if(!e.key||e.key.startsWith(prefix))refresh();
    }
    function visible(){if(document.visibilityState==='visible')refresh()}
    run.current=refresh;
    show('Reading checks…');refresh();
    window.addEventListener('online',refresh);
    window.addEventListener('offline',refresh);
    window.addEventListener('storage',onStorage);
    window.addEventListener('lyceum:guest-data-cleared',refresh);
    document.addEventListener('visibilitychange',visible);
    const timer=setInterval(()=>{if(canSync&&document.visibilityState==='visible')refresh()},120000);
    return ()=>{
      stopped=true;run.current=()=>{};clearInterval(timer);
      window.removeEventListener('online',refresh);
      window.removeEventListener('offline',refresh);
      window.removeEventListener('storage',onStorage);
      window.removeEventListener('lyceum:guest-data-cleared',refresh);
      document.removeEventListener('visibilitychange',visible);
    };
  },[scope,prefix,owner,canSync,read]);

  const ready=!!scope&&snapshot.scope===scope;
  function record(input:RecordInput){
    if(!ready)return;
    const entry={...input,at:Date.now(),id:crypto.randomUUID()};
    try{
      localStorage.setItem(prefix+'event:'+entry.id,JSON.stringify(entry));
      set({scope,events:read(),enabled:active(),status:active()?'Saving…':'This browser only'});
      mark('');run.current();
    }catch{mark(scope)}
  }
  async function removeCopies(){
    if(!ready||!owner||!canSync||active())return 'Pause sync before clearing this browser.';
    try{
      const {checks}=await study<{checks:Attempt[]}>(owner,'pull');
      if(active())return 'Pause sync before clearing this browser.';
      const local=read();
      combine(local,checks);
      const saved=new Set(checks.map(a=>a.id));
      const copies=local.filter(a=>saved.has(a.id));
      for(const e of copies)localStorage.removeItem(prefix+'event:'+e.id);
      run.current();
      return 'Removed '+copies.length+' local copies. Unsynced checks and cloud history were kept.';
    }catch{return 'Could not confirm the cloud copy. Please retry.'}
  }
  function toggle(){
    if(!ready||!canSync)return;
    try{
      const enabled=!active();
      localStorage.setItem(prefix+'sync',enabled?'on':'off');
      set(s=>({...s,enabled,status:enabled?'Saving…':'This browser only'}));
      run.current();
    }catch{mark(scope)}
  }
  const status=!ready?unavailable?'Reconnect to confirm your account':'Checking account…':
    volatile===scope?'Could not save to this device':snapshot.status;
  return <Context.Provider value={{ready,events:ready?snapshot.events:[],enabled:ready&&snapshot.enabled,
    canSync,record,status,toggle,removeCopies,refresh:()=>run.current()}}>{children}</Context.Provider>;
}
