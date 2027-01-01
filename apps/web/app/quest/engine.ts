export const skills = [
  {name:'Index explorer',trap:'Index vs value',goal:'Use zero-based positions.',hint:'Count positions from 0. A list of n items ends at index n − 1.',hi:'Pehla index 0 hota hai. Value aur position alag hain.'},
  {name:'Midpoint scout',trap:'Off by one',goal:'Find the lower middle of an inclusive interval.',hint:'Compute low + floor((high − low) / 2). Use indices, not values.',hi:'Low se high ka gap aadha karo, decimal hatao aur low jodo.'},
  {name:'Range keeper',trap:'Wrong half',goal:'Shrink the interval without keeping a rejected value.',hint:'If the target is larger, keep the right half starting at mid + 1. If smaller, end at mid − 1.',hi:'Target bada hai toh right jao. Chhota hai toh left. Jis number ko check kiya use dobara mat rakho.'},
  {name:'Search boss',trap:'Stopping too early',goal:'Count actual midpoint probes, including unsuccessful searches.',hint:'Mark each midpoint once, including the final hit. Stop if low exceeds high. An empty interval costs no probe.',hi:'Har baar middle wala number dekhne par ek count karo. Range khaali ho gayi toh ruk jao.'}
];
export const levels=skills.length*3;
export function trace(values:number[],target:number){
  const steps:{lo:number;hi:number;mid:number;text:string}[]=[];
  let lo=0,hi=values.length-1;
  while(lo<=hi){
    const mid=lo+Math.floor((hi-lo)/2),v=values[mid];
    const text=v===target?'Found at index '+mid:v<target?v+' < '+target+' → low = '+(mid+1):v+' > '+target+' → high = '+(mid-1);
    steps.push({lo,hi,mid,text});
    if(v===target)break;
    if(v<target)lo=mid+1;else hi=mid-1;
  }
  return steps;
}
export function exercise(level:number,run:number){
  const skill=Math.floor(level/3),stage=level%3,seed=(run*17+level*13)%97;
  const n=6+stage*2+(seed%3),a=12+seed,step=2+seed%5;
  const values=Array.from({length:n},(_,i)=>a+i*step+Math.floor(i/3));
  const pos=(seed+stage+2)%n;
  let target=values[pos],lo=0,hi=n-1,question='',answer='',why='',code='';
  if(skill===0){
    const at=stage===0?n-1:pos;
    code=stage===0?'last = len(A) − 1':stage===1?'A['+at+']':'findIndex(A, '+values[at]+')';
    question=stage===0?'What is the last valid index?':stage===1?'What value is stored at index '+at+'?':'Which index contains '+values[at]+'?';
    answer=String(stage===1?values[at]:at);
    why='There are '+n+' positions, numbered 0 to '+(n-1)+'. A['+at+'] holds '+values[at]+'.';
  }else if(skill===1){
    lo=stage?1+seed%3:0;hi=n-1-(stage===2?1:0);
    code='low = '+lo+'   high = '+hi+'   (inclusive)';
    question='Which index should be probed next? Use the lower midpoint.';
    answer=String(lo+Math.floor((hi-lo)/2));
    why=lo+' + floor(('+hi+' − '+lo+') / 2) = '+answer+'. A midpoint is a position.';
  }else if(skill===2){
    const mid=Math.floor(hi/2);
    target=stage===2?values[mid]+1:values[stage===0?n-1:0];
    code='low = 0   high = '+hi+'   target = '+target;
    question=target>values[mid]?'What is the new low index after one probe?':'What is the new high index after one probe?';
    answer=String(mid+(target>values[mid]?1:-1));
    why='Midpoint '+mid+' holds '+values[mid]+'. '+trace(values,target)[0].text+'.';
  }else{
    if(stage===2)target=values[pos]+1;
    if(stage===1)target=values[n-1];
    code='target = '+target+'   low = 0   high = '+hi;
    question='How many probes until found or ruled out? Use the lower midpoint.';
    const path=trace(values,target);
    answer=String(path.length);
    why=path.map(s=>'A['+s.mid+'] = '+values[s.mid]).join(' → ')+(values.includes(target)?'. Found.':'. Empty interval, target absent.');
  }
  return {skill,values,lo,hi,question,code,answer,why,trace:skill>=2?trace(values,target):[]};
}

// Compare the first unassisted attempt with a different problem at least two days later.
// A skipped check is neither success nor failure.
export type Pair={first:boolean;due:number;variant:number;later?:boolean};
export type Recall=Record<number,Pair>;
export function readRecall(value:unknown):Recall{
  const clean:Recall={};
  if(value&&typeof value==='object')for(const [k,p] of Object.entries(value)){
    const id=Number(k);
    if(Number.isInteger(id)&&id>=0&&id<levels&&p&&typeof p.first==='boolean'&&
      Number.isInteger(p.variant)&&p.variant>=0&&p.variant<97&&Number.isSafeInteger(p.due)&&
      p.due>0&&p.due<8.64e15&&(p.later===undefined||typeof p.later==='boolean'))clean[id]=p;
  }
  return clean;
}
export function remember(pair:Pair|undefined,correct:boolean,run:number,now:number):Pair{
  if(!pair)return {first:correct,variant:run%97,due:now+48*60*60*1000};
  if(pair.later===undefined&&now>=pair.due&&pair.variant!==run%97)return {...pair,later:correct};
  return pair;
}
