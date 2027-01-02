import {stories} from '../../app/stories/lessons';

export const topics = stories.map(s=>s.slug);
export type Attempt = {
  id:string; at:number; topic:string; kind:'story'|'review';
  correct:boolean; assisted:boolean; variant:number;
};
export function validAttempt(a:unknown):a is Attempt {
  if (!a || typeof a!=='object') return false;
  const v=a as Attempt;
  return typeof v.id==='string' && /^[a-f0-9-]{36}$/.test(v.id)
    && Number.isSafeInteger(v.at) && v.at>0 && v.at<=Date.now()+300000
    && topics.includes(v.topic) && ['story','review'].includes(v.kind)
    && typeof v.correct==='boolean' && typeof v.assisted==='boolean'
    && Number.isSafeInteger(v.variant) && v.variant>=0 && v.variant<100000
    && Object.keys(v).length===7;
}
export function combine(...lists:Attempt[][]){
  const all=new Map<string,Attempt>();
  for (const list of lists) for(const a of list) {
    if(!validAttempt(a))continue;
    const old=all.get(a.id);
    if(old && (Object.keys(old) as (keyof Attempt)[]).some(k=>old[k]!==a[k]))
      throw new Error('Conflicting check records. Sync paused.');
    all.set(a.id,a);
  }
  return [...all.values()].sort((a,b)=>a.at-b.at||a.id.localeCompare(b.id));
}

const day=86400000;

// Compare different questions. A guided attempt never supplies recall evidence.
export function recall(events:Attempt[],now=Date.now()){
  let first:Attempt|undefined;
  let followUp:Attempt|undefined;
  for(const e of events){
    if(e.kind!=='review'||e.at>now)continue;
    if(!first){
      if(e.correct&&!e.assisted)first=e;
      continue;
    }
    if(e.at-first.at<2*day || e.assisted)continue;
    if(exercise(e.topic,e.variant).prompt===exercise(first.topic,first.variant).prompt)continue;
    followUp=e;
    break;
  }
  const dueAt=first?first.at+2*day:0;
  const state=!first?'start':followUp?(followUp.correct?'retained':'missed'):now>=dueAt?'due':'waiting';
  return {state,dueAt,first,followUp};
}

export function plan(history:Attempt[],now=Date.now()) {
  return stories.map((story,index)=>{
    const events=history.filter(a=>a.topic===story.slug);
    const last=events.at(-1);
    let streak=0, next=0;
    for(const e of events){
      if(!e.correct||e.assisted){streak=0;next=0}
      else if(e.at>=next){
        streak++;next=e.at+day*[1,3,7,14][Math.min(3,streak-1)];
      }
    }
    const repair=last && (!last.correct||last.assisted);
    const memory=recall(events,now);
    const due=!!last && !repair && (next<=now||memory.state==='due');
    const priority=repair?0:due?1:!last?2:3;
    const reason=!last?'Try a first check to find your starting point.':
      !last.correct?'Your last answer missed this idea. Try a different example.':
      last.assisted?'You used a hint. Try a fresh example on your own.':
      memory.state==='due'?'48 hours have passed. Try a different question without a hint.':
      due?'Time for a spaced check. Can you recall it without help?':
      'Independent check passed. Next review '+new Date(next).toLocaleDateString()+'.';
    const previous=events.filter(e=>e.kind==='review').at(-1);
    let variant=previous?(previous.variant+1)%100000:0;
    if(memory.state==='due'&&memory.first){
      const avoid=[memory.first,previous].map(e=>e&&exercise(story.slug,e.variant).prompt);
      while(avoid.includes(exercise(story.slug,variant).prompt))variant=(variant+1)%100000;
    }
    return {story,index,last,reason,priority,next,variant,streak,count:events.length,memory};
  }).sort((a,b)=>a.priority-b.priority||a.next-b.next||(a.last?.at||0)-(b.last?.at||0)||a.index-b.index);
}

export function exercise(topic:string,n:number){
  const a=2+(n%8), b=3+(Math.floor(n/8)%7), c=a+2;
  function make(prompt:string,answer:number|string,work:string,errors:[number|string,string][]){
    return {prompt,answer:String(answer),work,errors};
  }
  switch(topic){
    case 'determinants': {
      const ad=a*c,bc=b*(a-1);
      return make('Find det [['+a+', '+b+'], ['+(a-1)+', '+c+']].',ad-bc,
        a+' × '+c+' − '+b+' × '+(a-1)+' = '+ad+' − '+bc+' = '+(ad-bc),
        [[ad+bc,'You added the two diagonal products. Subtract the second one.'],[bc-ad,'The subtraction is reversed. Start with the main diagonal.']]);
    }
    case 'motion':{
      const acceleration=3+((n*5+Math.floor(n/8))%11);
      const force=a*acceleration;
      return make('A '+a+' kg cart experiences a net force of '+force+' N. Find its acceleration in m/s².',acceleration,
        force+' ÷ '+a+' = '+acceleration+' m/s²',[[a*force,'You multiplied by mass. Divide the net force by mass instead.']]);
    }
    case 'atoms':return make('A nucleus has mass number '+(a+b+6)+' and '+(b+3)+' protons. How many neutrons?',a+3,
      (a+b+6)+' − '+(b+3)+' = '+(a+3),[[a+b+6,'Mass number already includes the protons.']]);
    case 'dna':{
      const bases='ATCG',pair='TAGC';
      const strand=[0,1,2,3].map(i=>bases[Math.floor((n+27)/4**i)%4]).join('');
      const match=[...strand].map(x=>pair[bases.indexOf(x)]).join('');
      return make('Write the four letters directly opposite '+strand+' in DNA, in the same order.',match,
        strand+' pairs with '+match,[[strand,'Pair each base with its partner instead of copying it.']]);
    }
    case 'trig':{
      const side=2*a, hyp=a*a+1, adj=a*a-1;
      return make('Opposite = '+side+', adjacent = '+adj+', hypotenuse = '+hyp+'. Find sin θ as a fraction.',side+'/'+hyp,
        'Opposite ÷ hypotenuse = '+side+'/'+hyp,[[adj+'/'+hyp,'That ratio is cosine. Use the side opposite θ.'],[side+'/'+adj,'That ratio is tangent. Use the hypotenuse below.']]);
    }
    case 'energy':return make('Find the kinetic energy in joules of a '+(2*b)+' kg ball moving at '+a+' m/s.',b*a*a,
      '½ × '+(2*b)+' × '+a+'² = '+b*a*a+' J',[[b*a,'Square the speed before multiplying.'],[2*b*a*a,'Remember to halve the product.']]);
    case 'solutions':return make('A '+(b*1000)+' mL solution contains '+(a*b)+' mol of solute. Find the concentration in mol/L.',a,
      (b*1000)+' mL = '+b+' L. '+(a*b)+' ÷ '+b+' = '+a+' mol/L',[[a/1000,'Convert millilitres to litres before dividing.']]);
    case 'algebra':return make('Solve for x. '+b+'x + '+c+' = '+(a*b+c),a,
      'Subtract '+c+' to get '+b+'x = '+a*b+'. Divide by '+b+' to get '+a+'.',[[a*b,'You isolated the term in x. Divide by its coefficient too.']]);
    default:throw new Error('Unknown topic');
  }
}
export function grade(q:ReturnType<typeof exercise>,input:string){
  const v=input.trim().replace(/−/g,'-').toUpperCase();
  if(/^[ATGC]{4}$/.test(q.answer)){
    if(!/^(?:[ATGC]\s*){4}$/.test(v))return null;
    const letters=v.replace(/\s/g,'');
    return {correct:letters===q.answer,reason:q.errors.find(([wrong])=>wrong===letters)?.[1]};
  }
  function number(x:string){
    if(!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:\s*\/\s*\d+)?$/.test(x))return NaN;
    const [top,bottom=1]=x.split('/').map(Number);
    return bottom?top/bottom:NaN;
  }
  const value=number(v);
  if(!Number.isFinite(value))return null;
  return {correct:Math.abs(number(q.answer)-value)<1e-9,
    reason:q.errors.find(([wrong])=>Math.abs(number(String(wrong))-value)<1e-9)?.[1]};
}
