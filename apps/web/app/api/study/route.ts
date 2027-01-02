import {NextRequest,NextResponse} from 'next/server';
import {backendOrigin} from '../../../lib/backendOrigin';
import {topics,validAttempt,type Attempt} from '../../../features/review/model';
import {prompts,type StudyAction,type StudyBody} from '../../../features/review/protocol';

export const dynamic='force-dynamic';
const response=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
const error=(status:number,detail:string)=>response({detail},status);
const handle=(v:unknown):v is string=>typeof v==='string' && /^[a-zA-Z0-9_.-]{3,50}$/.test(v);
const validId=(id:unknown):id is number=>typeof id==='number' && id>0 && Number.isSafeInteger(id);
const prefix='lyceum_check_v1';
const roomName=(topic:string)=>'Lyceum · '+topic;
const packet=(topic:string,index:number)=>'Study check · '+topic+' · '+prompts[index];

export async function POST(req:NextRequest){
  if(req.headers.get('x-lyceum-study')!=='1'||!req.headers.get('content-type')?.startsWith('application/json')||
    (req.headers.has('sec-fetch-site')&&req.headers.get('sec-fetch-site')!=='same-origin'))
    return error(403,'Use the Lyceum app.');
  const token=req.cookies.get('lyceum_session')?.value;
  if(!token)return error(401,'Sign in to Lyceum.');
  const raw=await req.text();
  if(raw.length>3000)return error(413,'Request too large.');
  const input=await Promise.resolve().then(()=>JSON.parse(raw)).catch(()=>null);
  if(!input||typeof input.actor!=='string')return error(400,'Missing account.');
  const {actor,action,target,id,messageId,topic,prompt,attempt}:StudyBody&{actor:string;action:StudyAction}=input;
  const invalid=()=>error(422,'Check the topic, username or selection.');
  try{
    const origin=backendOrigin();
    if(!origin)return error(503,'No study service is connected.');
    const url=new URL(origin);
    if(url.protocol!=='https:'&&!(url.protocol==='http:'&&['127.0.0.1','localhost'].includes(url.hostname)))
      return error(503,'Invalid service configuration.');
    const signal=AbortSignal.timeout(23000);
    async function call(path:string,method='GET',body?:unknown){
      const r=await fetch(origin!.replace(/\/$/,'')+'/api/'+path,{method,cache:'no-store',redirect:'error',signal,
        headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
        body:body===undefined?undefined:JSON.stringify(body)});
      if(!r.ok)throw r.status;
      return r.json();
    }
    const me=await call('identity/me');
    if(!actor||me.username!==actor)return error(409,'Account changed. Refresh this page.');
    if(me.role!=='student')return error(403,'A student account is required.');
    if(action==='pull'){
      const data=await call('os/offline/sync','POST');
      if(data.protocol_version!==1||!data.merged_state||!Number.isSafeInteger(data.device_operations))throw 503;
      const checks:Attempt[]=[];
      for(const [key,item] of Object.entries(data.merged_state)){
        if(key.startsWith(prefix+'|')){
          if(!validAttempt(item)||key!==prefix+'|'+item.id+'|attempt')throw 409;
          checks.push(item);
        }
      }
      return response({checks,operations:data.device_operations});
    }
    if(action==='append'){
      if(!validAttempt(attempt))return invalid();
      // The shared backend retains the latest 5,000 operations per student.
      // Reserve capacity for its other clients and reject conflicting IDs.
      const before=await call('os/offline/sync','POST');
      const existing=before.merged_state?.[prefix+'|'+attempt.id+'|attempt'];
      if(existing){
        if(!validAttempt(existing)||Object.keys(existing).some(k=>existing[k as keyof Attempt]!==attempt[k as keyof Attempt]))throw 409;
        return response({accepted:true});
      }
      if(!Number.isSafeInteger(before.device_operations)||before.device_operations>=4900)
        return error(409,'Account history full. Sync paused.');
      const result=await call('os/offline/op','POST',{device_id:'lyceum-web',entity:prefix,
        entity_id:attempt.id,field:'attempt',value:attempt,logical_clock:1});
      if(!result.accepted||result.op?.entity_id!==attempt.id)throw 503;
      return response({accepted:true});
    }
    const snap=await call('advanced/social');
    const blocks:string[]=snap.blocks;
    const allowed=(s:string)=>handle(s)&&s!==actor&&!blocks.includes(s);
    const connected:string[]=snap.connected.filter(allowed);
    const incoming=snap.follow_requests_incoming.filter((r:{sender_id:string})=>allowed(r.sender_id))
      .map((r:{id:number;sender_id:string})=>({id:r.id,from:r.sender_id}));
    if(action==='contacts')return response({connected,blocked:blocks.filter(handle),incoming,
      pending:snap.follow_requests_outgoing.map((r:{receiver_id:string})=>r.receiver_id).filter(allowed)});
    if(action==='accept'||action==='decline'){
      if(!validId(id)||!incoming.some((r:{id:number})=>r.id===id))return error(403,'No matching incoming request.');
      await call('advanced/social/follow-request/respond','POST',{request_id:id,status:action==='accept'?'accepted':'declined'});
      return response({ok:true});
    }
    if(action==='send'||action==='post'){
      if(!topic||!topics.includes(topic)||typeof prompt!=='number'||!Number.isInteger(prompt)||!prompts[prompt])return invalid();
    }
    async function blockAccount(name:string){
      await call('advanced/social/block','POST',{target_id:name});
      if(connected.includes(name))await call('advanced/social/follow','DELETE',{target_id:name});
    }
    function messages(rows:Record<string,unknown>[],room=false){
      return rows.flatMap(row=>{
        const sender=room?row.user_id:row.sender_id;
        if(typeof sender!=='string'||blocks.includes(sender)||!validId(row.id)||typeof row.created_at!=='string')return [];
        const text=room?row.message:row.body;
        if(typeof text!=='string')return [];
        const slug=text.split(' · ')[1];
        if(!topics.includes(slug))return [];
        const p=prompts.findIndex((_,i)=>text===packet(slug,i));
        return p<0?[]:[{id:row.id,own:sender===actor,topic:slug,prompt:p,at:row.created_at}];
      });
    }
    if(['rooms','create','join','leave','post','thread','reportMessage','blockMember'].includes(action)){
      if(!topic||!topics.includes(topic))return invalid();
      const rows=(await call('study-rooms?topic='+encodeURIComponent(topic))).rooms;
      const rooms=rows.filter((r:{topic:string;title:string})=>r.topic===topic&&r.title===roomName(topic));
      if(action==='rooms')return response(rooms.map((r:{id:number;joined:boolean;member_count:number})=>
        ({id:r.id,topic,joined:r.joined,count:r.member_count})));
      if(action==='create'){
        if(rooms.length)return error(409,'A circle already exists. Refresh to join it.');
        const result=await call('study-rooms','POST',{topic,title:roomName(topic)});
        return response({id:result.room_id});
      }
      const room=rooms.find((r:{id:number})=>r.id===id);
      if(!validId(id)||!room) return error(404,'Circle unavailable.');
      const path='study-rooms/'+id;
      if(action==='join'){await call(path+'/join','POST');return response({ok:true})}
      if(!room.joined)return error(403,'Join the circle first.');
      if(action==='leave'){await call(path+'/leave','DELETE');return response({ok:true})}
      if(action==='thread'||action==='reportMessage'||action==='blockMember'){
        const rows=(await call(path+'/messages')).messages as Record<string,unknown>[];
        const shown=messages(rows,true).filter(m=>m.topic===topic);
        if(action==='thread')return response(shown);
        // Derive the sender from the member-visible thread, never a provided account.
        if(target!==undefined||!validId(messageId)||!shown.some(m=>m.id===messageId&&!m.own))return error(403,'Message unavailable.');
        const author=rows.find(row=>row.id===messageId)?.user_id;
        if(!handle(author)||!allowed(author))return error(403,'Member unavailable.');
        if(action==='blockMember')await blockAccount(author);
        else await call('study-rooms/safety','POST',{action:'report',target_user_id:author,room_id:id,
          reason:'Review study prompt '+messageId+' in circle '+id});
        return response({ok:true});
      }
      if(action!=='post')return invalid();
      await call(path+'/messages','POST',{message:packet(topic,prompt!)});
      return response({ok:true});
    }
    if(!target||!allowed(target))return invalid();
    if(action==='follow'){
      if(connected.includes(target)||snap.follow_requests_outgoing.some((r:{receiver_id:string})=>r.receiver_id===target))
        return error(409,'Already connected or awaiting a reply.');
      if(incoming.some((r:{from:string})=>r.from===target))return error(409,'Review the incoming request first.');
      await call('advanced/social/follow','POST',{target_id:target});
    }else if(action==='report'){
      await call('study-rooms/safety','POST',{action:'report',target_user_id:target,reason:'Study contact reported for review'});
    }else if(action==='block'){
      await blockAccount(target);
    }else if(!connected.includes(target)){
      return error(403,'A mutual connection is required.');
    }else if(action==='unfollow'){
      await call('advanced/social/follow','DELETE',{target_id:target});
    }else if(action==='direct'){
      return response(messages((await call('advanced/dm/'+encodeURIComponent(target))).messages));
    }else if(action==='send'){
      await call('advanced/dm','POST',{receiver_id:target,kind:'text',body:packet(topic!,prompt!)});
    }else return invalid();
    return response({ok:true});
  }catch(e){
    if(e===401)return error(401,'Session expired. Sign in again.');
    if(e===403)return error(403,'This account does not have access.');
    if(e===400||e===422)return invalid();
    if(e===409)return error(409,'Conflicting records. Sync paused.');
    return error(503,'Connection interrupted. Refresh to check the latest status.');
  }
}
