export type Identity = {username:string; name:string; role:string};
export class AccessError extends Error {
  constructor(message:string,readonly status:number){super(message)}
}
type Operation='login'|'signup'|'session'|'logout'|'change-password'|'recover';
export async function access<T=unknown>(action:Operation, body?:Record<string,string>):Promise<T>{
  const res=await fetch('/api/school/'+action,{
    method:body?'POST':'GET', credentials:'same-origin', cache:'no-store',
    headers:{'Content-Type':'application/json','X-Lyceum-School':'1'},
    body:body?JSON.stringify(body):undefined, signal:AbortSignal.timeout(22000)
  }).catch(()=>{throw new AccessError('Connection interrupted. Check your connection and try again.',0)});
  const data=await res.json().catch(()=>null);
  if(!res.ok||!data) throw new AccessError(data?.detail||'Account service unavailable. Try again later.',res.status);
  return data;
}
export function notifySession(){
  window.dispatchEvent(new Event('lyceum-session'));
  if(typeof BroadcastChannel==='function'){
    const bus=new BroadcastChannel('lyceum-school');
    bus.postMessage('session');
    bus.close();
  }
}

const destinations=['/','/review','/connections','/today','/learn','/learn/matrices','/learn/journeys','/practice','/tutor','/progress','/stories',
  '/study-rooms','/settings/timetable','/quest','/settings','/codex','/flashcards','/exams','/knowledge-world',
  '/arena','/school','/account','/doubt-world','/labs','/graphing','/whiteboard','/onboarding','/parent'];
export function destination(value:string|null){
  return value&&destinations.includes(value)?value:null;
}
const prefix='lyceum_resume_v1:';
export function savePosition(id:string,path:string){
  if(!destination(path)||['/','/account','/school','/settings','/onboarding','/parent'].includes(path))return;
  try{localStorage.setItem(prefix+id,path)}catch{}
}
export function resumePosition(id:string){
  try{return destination(localStorage.getItem(prefix+id))}catch{return null}
}
export function forgetPosition(id:string){
  try{localStorage.removeItem(prefix+id)}catch{}
}
