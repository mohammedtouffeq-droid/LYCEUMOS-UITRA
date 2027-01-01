'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {PLAN,PING,quietAt,minuteOf,blank,clock,due,occurrences,readPlan,target,type Plan} from '../lib/planner';
import {GUEST_DATA_CLEARED_EVENT} from '../lib/studentProfile';
import ui from '../app/settings/timetable/plan.module.css';

export function usePlan(){
  const [plan,setPlan]=useState<Plan>(blank);
  const [now,setNow]=useState<Date|null>(null);
  const [problem,setProblem]=useState(false);
  useEffect(()=>{
    function sync(){
      setNow(new Date());
      try{setPlan(readPlan());setProblem(false)}catch{setPlan(blank);setProblem(true)}
    }
    sync();
    const timer=setInterval(()=>setNow(new Date()),15000);
    const events=[PLAN,'storage','focus','pageshow',GUEST_DATA_CLEARED_EVENT];
    events.forEach(e=>window.addEventListener(e,sync));
    document.addEventListener('visibilitychange',sync);
    return ()=>{clearInterval(timer);events.forEach(e=>window.removeEventListener(e,sync));document.removeEventListener('visibilitychange',sync)};
  },[]);
  return {plan,now,problem};
}

export async function deviceAlert(test=false){
  if(!('Notification' in window)||Notification.permission!=='granted')throw Error('Permission unavailable');
  const opts={body:test?'Test reminder received.':'Time for your next activity. Open your timetable.',tag:'lyceum-timetable'};
  const sw='serviceWorker' in navigator?await navigator.serviceWorker.getRegistration():null;
  if(sw?.active)await sw.showNotification('Lyceum',opts);
  else {
    const n=new Notification('Lyceum',opts);
    n.onclick=()=>{window.focus();location.assign('/settings/timetable');n.close()};
  }
}

export default function PlanClock(){
  const [alert,setAlert]=useState<{title:string;href:string;end:number;key:string;failed?:boolean}|null>(null);
  useEffect(()=>{
    let active=true;
    const tick=()=>{
      try{
        const p=readPlan(),now=new Date(),item=due(p,now);
        setAlert(prev=>prev && prev.end>now.getTime() && p.alerts && !quietAt(p,minuteOf(now)) &&
          occurrences(p,now,0).some(x=>!x.entry&&x.b.remind&&[x.date,x.b.id,x.b.start].join(":")===prev.key)?prev:null);
        if(!item)return;
        const key=[item.date,item.b.id,item.b.start].join(":");
        if(localStorage.getItem(PING)===key)return;
        localStorage.setItem(PING,key);
        setAlert({title:item.b.title,href:target(item.b)||'/settings/timetable',end:item.end.getTime(),key});
        if(p.desktop)void deviceAlert().catch(()=>{if(active)setAlert(a=>a?.key===key?{...a,failed:true}:a)});
      }catch{setAlert(null)}
    };
    const check=()=>{
      if('locks' in navigator && navigator.locks?.request){
        void navigator.locks.request('lyceum-reminders',()=>{if(active)tick()}).catch(()=>{if(active)tick()});
      }else tick();
    };
    check();
    const timer=setInterval(check,15000);
    const events=[PLAN,'storage','pageshow',GUEST_DATA_CLEARED_EVENT];
    for(const e of events)window.addEventListener(e,check);
    document.addEventListener('visibilitychange',check);
    return ()=>{active=false;clearInterval(timer);for(const e of events)window.removeEventListener(e,check);document.removeEventListener('visibilitychange',check)};
  },[]);
  if(!alert)return null;
  return <aside className={ui.toast} aria-label="Timetable reminder">
    <div role="status"><strong>Time for {alert.title}</strong>{alert.failed&&<p>Device alert unavailable. Check notification settings.</p>}</div>
    <Link href={alert.href} onClick={()=>setAlert(null)}>Open</Link>
    <button onClick={()=>setAlert(null)}>Dismiss</button>
  </aside>;
}

export function NextActivity(){
  const {plan,now}=usePlan();
  if(!now||!plan.blocks.length)return null;
  const item=occurrences(plan,now).find(x=>!x.entry);
  if(!item)return null;
  return <div className={ui.next}>
    <div><small>{item.start<=now?'Happening now':'Up next'} · {item.start.toLocaleDateString(undefined,{weekday:'short'})} {clock(item.b.start)} – {clock(item.b.end)}</small>
    <strong>{item.b.title}</strong></div>
    {target(item.b)&&<Link href={target(item.b)}>Start →</Link>}
    <Link href="/settings/timetable">Timetable</Link>
  </div>;
}
