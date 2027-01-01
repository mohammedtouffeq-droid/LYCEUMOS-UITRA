'use client';

import {createContext,useContext,useEffect,useState,type ReactNode} from 'react';
import {usePathname} from 'next/navigation';
import {access,AccessError,savePosition,type Identity} from './access';
import {fetchCurrentScholar,getStoredSessionToken,SESSION_TOKEN_KEY,type ScholarProfile} from '../../lib/supabaseStudyRooms';

type State={user:Identity|null; rooms:ScholarProfile|null; checking:boolean; unavailable:boolean};
const empty:State={user:null,rooms:null,checking:true,unavailable:false};
const Session=createContext<State>(empty);
export const useSession=()=>useContext(Session);

export function SessionProvider({children}:{children:ReactNode}){
  const path=usePathname();
  const [state,set]=useState(empty);
  useEffect(()=>{
    let generation=0;
    const bus=typeof BroadcastChannel==='function'?new BroadcastChannel('lyceum-school'):null;
    function checkSession(background=false){
      const id=++generation;
      if(!background)set(empty);
      void access<Identity>('session').then(user=>{
        if(id===generation)set(s=>({...s,user,checking:false,unavailable:false}));
      }).catch(error=>{
        if(id===generation)set(s=>({...s,user:null,checking:false,unavailable:!(error instanceof AccessError&&error.status===401)}));
      });
      if(getStoredSessionToken()) void fetchCurrentScholar().then(rooms=>{
        if(id===generation)set(s=>({...s,rooms}));
      });
      else if(background)set(s=>s.rooms?{...s,rooms:null}:s);
    }
    function refresh(){checkSession()}
    function storage(e:StorageEvent){if(e.key===SESSION_TOKEN_KEY||!e.key)refresh()}
    function restore(e:PageTransitionEvent){if(e.persisted)refresh()}
    refresh();
    if(bus)bus.onmessage=refresh;
    window.addEventListener('pageshow',restore);
    window.addEventListener('storage',storage);
    window.addEventListener('lyceum-session',refresh);
    window.addEventListener('lyceum-auth-changed',refresh);
    const timer=setInterval(()=>{if(document.visibilityState==='visible')checkSession(true)},300000);
    return ()=>{
      ++generation;bus?.close();clearInterval(timer);
      window.removeEventListener('pageshow',restore);
      window.removeEventListener('storage',storage);
      window.removeEventListener('lyceum-session',refresh);
      window.removeEventListener('lyceum-auth-changed',refresh);
    };
  },[]);
  useEffect(()=>{if(state.user)savePosition(state.user.username,path)},[state.user,path]);
  return <Session.Provider value={state}>{children}</Session.Provider>
}
