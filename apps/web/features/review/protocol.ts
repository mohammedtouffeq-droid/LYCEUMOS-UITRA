import type {Attempt} from './model';

export const prompts=[
  'Can we review this concept together?',
  'Which formula should we use?',
  'Try the diagram before the question.',
  'Can you explain the first step?',
  'Let’s try a new question without hints.',
  'That helped. Thank you!'
];
export type ConnectionList={connected:string[];blocked:string[];incoming:{id:number;from:string}[];pending:string[]};
export type Room={id:number;topic:string;joined:boolean;count:number};
export type Message={id:number;own:boolean;topic:string;prompt:number;at:string};
export type StudyAction='pull'|'append'|'contacts'|'follow'|'unfollow'|'accept'|'decline'|'block'|'report'|
  'direct'|'send'|'rooms'|'create'|'join'|'leave'|'thread'|'post'|'reportMessage'|'blockMember';
export type StudyBody={target?:string;messageId?:number;topic?:string;prompt?:number;id?:number;attempt?:Attempt};
export async function study<T>(actor:string,action:StudyAction,values:StudyBody={}):Promise<T>{
  const r=await fetch('/api/study',{method:'POST',credentials:'same-origin',cache:'no-store',
    headers:{'Content-Type':'application/json','X-Lyceum-Study':'1'},
    signal:AbortSignal.timeout(26000),body:JSON.stringify({actor,action,...values})});
  const data=await r.json();
  if(!r.ok)throw new Error(data.detail||'Study service unavailable.');
  return data;
}
