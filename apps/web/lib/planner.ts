export const PLAN = 'lyceum_plan_v1';
export const PING = 'lyceum_plan_ping_v1';
export const QUEST = 'lyceum_quest_v1';
export const DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
export const kinds = ['Study','Revision','Class','Break','Sleep','Personal'] as const;
export const routes = {
  'No link':'', 'Coding quest':'/quest', 'Study stories':'/stories', 'Practice':'/practice',
  'Tutor':'/tutor', 'Exam':'/exams', 'Syllabus':'/learn#topics', 'Flashcards':'/flashcards',
  'Matrices':'/learn/matrices', 'Coding lab':'/codex',
};
export type Block = {id:string; title:string; days:number[]; start:number; end:number; kind:typeof kinds[number]; link:keyof typeof routes; remind:boolean; pack?:string; topic?:string};
export type Entry = {id:string; date:string; state:'done'|'skip'; duration:number; kind:Block['kind']};
export type Plan = {blocks:Block[]; history:Entry[]; alerts:boolean; desktop:boolean; quiet:boolean; from:number; until:number};
export const blank:Plan = {blocks:[],history:[],alerts:false,desktop:false,quiet:true,from:1320,until:420};
export const pad=(n:number)=>String(n).padStart(2,'0');
export const clock=(n:number)=>pad(Math.floor(n/60))+':'+pad(n%60);
export const minutes=(s:string)=>/^([01]\d|2[0-3]):[0-5]\d$/.test(s)?Number(s.slice(0,2))*60+Number(s.slice(3)):NaN;
export const minuteOf=(d:Date)=>d.getHours()*60+d.getMinutes();
export const duration=(b:Block)=>(b.end-b.start+1440)%1440;
export const pretty=(n:number)=>n>=60?Math.floor(n/60)+'h'+(n%60?' '+n%60+'m':''):n+'m';
export const dateKey=(d:Date)=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
export const dayAt=(d:Date,offset:number)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+offset,12);
export const target=(b:Block)=> b.link==='Syllabus' && b.pack && b.topic ?
  '/learn?'+new URLSearchParams({pack:b.pack,topic:b.topic})+'#topics' : routes[b.link];
const validTime=(n:number)=>Number.isInteger(n)&&n>=0&&n<1440;
const validId=(s:string)=>typeof s==='string'&&/^[a-zA-Z0-9_-]{1,48}$/.test(s);
export function validBlock(b:Block) {
  return b && validId(b.id) && typeof b.title==='string' && !!b.title.trim() && b.title.length<=64 &&
    Array.isArray(b.days) && b.days.length>0 && b.days.length<=7 && new Set(b.days).size===b.days.length &&
    b.days.every(n=>Number.isInteger(n)&&n>=0&&n<=6) && validTime(b.start)&&validTime(b.end)&&duration(b)>0 &&
    kinds.includes(b.kind) && Object.hasOwn(routes,b.link) && typeof b.remind==='boolean' &&
    (!b.pack || validId(b.pack)) && (!b.topic || (typeof b.topic==='string' && /^[a-z0-9-]{1,120}$/.test(b.topic)));
}
export function readPlan():Plan {
  const raw=localStorage.getItem(PLAN);
  if(!raw)return blank;
  const p:Plan=JSON.parse(raw);
  if(!p||!Array.isArray(p.blocks)||!p.blocks.every(validBlock)||new Set(p.blocks.map(b=>b.id)).size!==p.blocks.length||
    !Array.isArray(p.history)||!p.history.every(e=>e&&validId(e.id)&&/^\d{4}-\d\d-\d\d$/.test(e.date)&&
      ['done','skip'].includes(e.state)&&kinds.includes(e.kind)&&validTime(e.duration))||
    !validTime(p.from)||!validTime(p.until)||![p.alerts,p.desktop,p.quiet].every(b=>typeof b==='boolean'))
    throw Error('Invalid timetable');
  return p;
}
export function changePlan(fn:(current:Plan)=>Plan) {
  const p=fn(readPlan());
  const cutoff=dateKey(dayAt(new Date(),-27));
  localStorage.setItem(PLAN,JSON.stringify({...p,history:p.history.filter(e=>e.date>=cutoff)}));
  window.dispatchEvent(new Event(PLAN));
}
export function segments(blocks:Block[],day:number) {
  return blocks.flatMap(b=>{
    const spans:{b:Block;left:number;right:number;carry:boolean}[]=[];
    if(b.days.includes(day))spans.push({b,left:b.start,right:b.end<b.start?1440:b.end,carry:false});
    if(b.end<b.start&&b.end>0&&b.days.includes((day+6)%7))spans.push({b,left:0,right:b.end,carry:true});
    return spans;
  }).sort((a,b)=>a.left-b.left);
}
export function conflict(blocks:Block[],candidate:Block) {
  for(let d=0;d<7;d++){
    const existing=segments(blocks.filter(b=>b.id!==candidate.id),d);
    for(const span of segments([candidate],d)){
      const hit=existing.find(x=>x.left<span.right && x.right>span.left);
      if(hit)return DAYS[d]+' overlaps '+hit.b.title+' at '+clock(Math.max(span.left,hit.left));
    }
  }
  return '';
}
export function quietAt(p:Plan,n:number){
  return p.quiet && (p.from===p.until || (p.from<p.until ? n>=p.from&&n<p.until : n>=p.from||n<p.until));
}
export function occurrences(p:Plan,now:Date,days=7) {
  const list:{b:Block;start:Date;end:Date;date:string;entry?:Entry}[]=[];
  for(let n=-1;n<=days;n++){
    const d=dayAt(now,n),date=dateKey(d);
    for(const b of p.blocks.filter(b=>b.days.includes(d.getDay()))){
      const start=new Date(d),end=new Date(d);
      start.setHours(0,b.start,0,0);end.setHours(0,b.start+duration(b),0,0);
      if(end<=now||minuteOf(start)!==b.start)continue;
      list.push({b,start,end,date,entry:p.history.find(e=>e.date===date&&e.id===b.id)});
    }
  }
  return list.sort((a,b)=>a.start.getTime()-b.start.getTime());
}
export function due(p:Plan,now:Date){
  if(!p.alerts||quietAt(p,minuteOf(now)))return;
  return occurrences(p,now,0).find(x=>!x.entry&&x.b.remind&&x.start<=now&&
    now.getTime()-x.start.getTime()<60000&&!quietAt(p,x.b.start));
}
function fold(line:string){
  let result='',width=0;
  for(const ch of line){
    const size=new TextEncoder().encode(ch).length;
    if(width+size>75){result+='\r\n ';width=1}
    result+=ch;width+=size;
  }
  return result;
}
const utc=(d:Date)=>d.toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
export function calendar(p:Plan,now:Date){
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Lyceum//Planner 1//EN','CALSCALE:GREGORIAN'];
  for(const {b,start,end,date,entry} of occurrences(p,now,27)){
    if(start<=now||entry)continue;
    const title=b.title.replace(/[\r\n]+/g,' ').replace(/[\\;,]/g,c=>'\\'+c);
    lines.push('BEGIN:VEVENT','UID:'+b.id+'-'+date+'@lyceum.local','DTSTAMP:'+utc(now),
      'DTSTART:'+utc(start),'DTEND:'+utc(end),'SUMMARY:'+title);
    if(b.remind&&!quietAt(p,b.start))lines.push('BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:PT0S','DESCRIPTION:Lyceum activity','END:VALARM');
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n')+'\r\n';
}
