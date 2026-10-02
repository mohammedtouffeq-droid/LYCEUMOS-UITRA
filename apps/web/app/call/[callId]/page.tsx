'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import {useParams,useRouter} from 'next/navigation';
import {api,apiBase} from '../../../lib/api';

type Participant={user_id:string;name?:string;status?:string};
type CallInfo={id:string;kind:'direct'|'class';host_id:string;target_user_id?:string|null;title:string;status:string;max_participants:number};
type Signal={type:string;user_id?:string;sender_id?:string;peer_id?:string;target_id?:string;offer?:RTCSessionDescriptionInit;answer?:RTCSessionDescriptionInit;candidate?:RTCIceCandidateInit;enabled?:boolean;kind?:string;value?:string;command?:string;reason?:string};
type ChatItem={id:string;sender_id:string;text:string;time:string;isMe:boolean};

const DEFAULT_ICE:RTCIceServer[]=[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']}];

export default function CallPage(){
 const params=useParams<{callId:string}>(); const callId=String(params.callId); const router=useRouter();
 const [call,setCall]=useState<CallInfo|null>(null); const [participants,setParticipants]=useState<Participant[]>([]); const [me,setMe]=useState('');
 const [remoteStreams,setRemoteStreams]=useState<Record<string,MediaStream>>({}); const [remoteStates,setRemoteStates]=useState<Record<string,{audio:boolean;video:boolean;screen:boolean;hand:boolean}>>({});
 const [localStream,setLocalStream]=useState<MediaStream|null>(null); const [screenStream,setScreenStream]=useState<MediaStream|null>(null);
 const [mic,setMic]=useState(true); const [camera,setCamera]=useState(true); const [sharing,setSharing]=useState(false); const [hand,setHand]=useState(false);
 const [reaction,setReaction]=useState(''); const [connected,setConnected]=useState(false); const [status,setStatus]=useState('Securing your private classroom…');
 const [showSafety,setShowSafety]=useState(false); const [selectedSafety,setSelectedSafety]=useState(''); const [busy,setBusy]=useState(false);
 const [caption,setCaption]=useState(''); const [captionsOn,setCaptionsOn]=useState(false);
 const [copied,setCopied]=useState(false); const [activeDrawer,setActiveDrawer]=useState<'chat'|'people'|null>(null);
 const [chatMessages,setChatMessages]=useState<ChatItem[]>([]); const [chatInput,setChatInput]=useState(''); const [unreadChat,setUnreadChat]=useState(0);
 const [currentTime,setCurrentTime]=useState('');

 const ws=useRef<WebSocket|null>(null); const peers=useRef<Record<string,RTCPeerConnection>>({}); const remoteVideo=useRef<Record<string,HTMLVideoElement|null>>({});
 const localVideo=useRef<HTMLVideoElement|null>(null); const screenVideo=useRef<HTMLVideoElement|null>(null); const recognition=useRef<any>(null);
 const currentIce=useRef<RTCIceServer[]>(DEFAULT_ICE); const localStreamRef=useRef<MediaStream|null>(null); const screenStreamRef=useRef<MediaStream|null>(null);

 const isHost=!!call && call.host_id===me;
 const visibleParticipants=useMemo(()=>participants.filter(p=>p.user_id!==me),[participants,me]);

 // Screen sharing presenter detection
 const presenterId = useMemo(()=>{
   if(sharing) return me;
   for(const p of visibleParticipants){
     if(remoteStates[p.user_id]?.screen) return p.user_id;
   }
   return null;
 },[sharing,me,visibleParticipants,remoteStates]);

 useEffect(()=>{
   const tick=()=>setCurrentTime(new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}));
   tick();
   const timer=setInterval(tick,1000);
   return ()=>clearInterval(timer);
 },[]);

 useEffect(()=>{
   let cancelled=false;
   (async()=>{
     try{
       const r:any=await api<any>(`/api/calls/${encodeURIComponent(callId)}`);
       if(cancelled) return;
       setCall(r.call);
       setParticipants(r.participants||[]);
       const j:any=await api<any>(`/api/calls/${encodeURIComponent(callId)}/join`,{method:'POST'});
       setParticipants(j.participants||[]);
       const t:any=await api<any>(`/api/calls/${encodeURIComponent(callId)}/ticket`,{method:'POST'});
       await startMedia(t.ice_servers||DEFAULT_ICE);
       connectSocket(t.ticket);
       setStatus('Live · encrypted media transport active');
     }catch(e:any){
       if(!cancelled) setStatus(e.message||'Unable to enter this classroom.');
     }
   })();
   return ()=>{cancelled=true;cleanup();};
 },[callId]);

 async function startMedia(iceServers:RTCIceServer[]){
   currentIce.current=iceServers;
   const isVideoDisabled = typeof window !== 'undefined' && (
     new URLSearchParams(window.location.search).get('video') === '0' ||
     new URLSearchParams(window.location.search).get('audioOnly') === '1'
   );
   try{
     const stream = await navigator.mediaDevices.getUserMedia({
       audio: true,
       video: isVideoDisabled ? false : { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30, max: 30 } }
     });
     setLocalStream(stream);
     if(localVideo.current && !isVideoDisabled){
       localVideo.current.srcObject=stream;
       localVideo.current.muted=true;
     }
     setMic(true);
     setCamera(!isVideoDisabled);
     return stream;
   }catch(e){
     try {
       const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
       setLocalStream(audioStream);
       setMic(true);
       setCamera(false);
       return audioStream;
     } catch {
       setStatus('Microphone permission is needed for live session.');
       throw e;
     }
   }
 }

 function connectSocket(ticket:string){
   const base=apiBase();
   const wsBase=base.replace(/^http/,'ws');
   const socket=new WebSocket(`${wsBase}/api/calls/ws/${encodeURIComponent(callId)}?ticket=${encodeURIComponent(ticket)}`);
   ws.current=socket;
   socket.onopen=()=>setConnected(true);
   socket.onclose=()=>{setConnected(false);setStatus('Call connection ended.');};
   socket.onerror=()=>setStatus('Signal connection error.');
   socket.onmessage=async ev=>{
     try{
       const m:Signal=JSON.parse(ev.data);
       await handleSignal(m);
     }catch{}
   };
 }

 async function handleSignal(m:Signal){
   if(m.type==='ready'){setMe(m.user_id||'');return;}
   if(m.type==='peer-joined'&&m.peer_id){await createOffer(m.peer_id);return;}
   if(m.type==='offer'&&m.sender_id&&m.offer){
     const pc=ensurePeer(m.sender_id);
     await pc.setRemoteDescription(m.offer);
     const answer=await pc.createAnswer();
     await pc.setLocalDescription(answer);
     send({type:'answer',target_id:m.sender_id,answer});
     return;
   }
   if(m.type==='answer'&&m.sender_id&&m.answer){
     const pc=peers.current[m.sender_id];
     if(pc) await pc.setRemoteDescription(m.answer);
     return;
   }
   if(m.type==='ice'&&m.sender_id&&m.candidate){
     const pc=peers.current[m.sender_id];
     if(pc) try{await pc.addIceCandidate(m.candidate);}catch{}
     return;
   }
   if(m.type==='peer-left'&&m.peer_id){dropPeer(m.peer_id);return;}
   if(m.type==='call-ended'){
     setStatus(m.reason==='safety'?'Call terminated by Safety Center.':'The host concluded the classroom.');
     window.setTimeout(()=>router.push('/study-rooms'),800);
     return;
   }
   if(m.type==='media-state'&&m.sender_id){
     setRemoteStates(s=>({
       ...s,
       [m.sender_id!]:{
         ...(s[m.sender_id!]||{audio:true,video:true,screen:false,hand:false}),
         audio:m.kind==='audio'?!!m.enabled:(s[m.sender_id!]?.audio??true),
         video:m.kind==='video'?!!m.enabled:(s[m.sender_id!]?.video??true)
       }
     }));
     return;
   }
   if(m.type==='screen-state'&&m.sender_id){
     setRemoteStates(s=>({
       ...s,
       [m.sender_id!]:{...(s[m.sender_id!]||{audio:true,video:true,screen:false,hand:false}),screen:!!m.enabled}
     }));
     return;
   }
   if(m.type==='raise-hand'&&m.sender_id){
     setRemoteStates(s=>({
       ...s,
       [m.sender_id!]:{...(s[m.sender_id!]||{audio:true,video:true,screen:false,hand:false}),hand:!!m.enabled}
     }));
     return;
   }
   if(m.type==='chat-message'&&m.value){
     const now=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
     setChatMessages(prev=>[...prev,{id:Math.random().toString(36).slice(2),sender_id:m.sender_id||'Participant',text:m.value||'',time:now,isMe:false}]);
     if(activeDrawer!=='chat') setUnreadChat(u=>u+1);
     return;
   }
   if(m.type==='reaction'&&m.sender_id){
     setReaction(`${m.sender_id}:${m.value||'✦'}`);
     window.setTimeout(()=>setReaction(''),1600);
     return;
   }
   if(m.type==='host-command'&&m.command){
     if(m.command==='mute'){setMic(false);localStream?.getAudioTracks().forEach(t=>t.enabled=false);}
     if(m.command==='camera-off'){setCamera(false);localStream?.getVideoTracks().forEach(t=>t.enabled=false);}
     if(m.command==='end'){leave(true);}
   }
 }

 function send(payload:Signal){
   if(ws.current?.readyState===WebSocket.OPEN) ws.current.send(JSON.stringify(payload));
 }

 function ensurePeer(id:string){
   if(peers.current[id]) return peers.current[id];
   const pc=new RTCPeerConnection({iceServers:currentIce.current});
   const stream=localStreamRef.current;
   if(stream) stream.getTracks().forEach(t=>pc.addTrack(t,stream));
   if(screenStreamRef.current) screenStreamRef.current.getVideoTracks().forEach(t=>pc.addTrack(t,screenStreamRef.current!));
   pc.onicecandidate=e=>{if(e.candidate)send({type:'ice',target_id:id,candidate:e.candidate.toJSON()});};
   pc.ontrack=e=>{const s=e.streams[0];if(s)setRemoteStreams(prev=>({...prev,[id]:s}));};
   pc.onconnectionstatechange=()=>{if(['failed','closed','disconnected'].includes(pc.connectionState))dropPeer(id);};
   peers.current[id]=pc;
   return pc;
 }

 useEffect(()=>{
   localStreamRef.current=localStream;
   if(localStream){
     Object.keys(peers.current).forEach(k=>{
       const pc=peers.current[k];
       pc.getSenders().forEach(s=>{
         if(s.track?.kind==='audio'){
           const t=localStream.getAudioTracks()[0];
           if(t) s.replaceTrack(t);
         }
         if(s.track?.kind==='video'&&!screenStreamRef.current){
           const t=localStream.getVideoTracks()[0];
           if(t) s.replaceTrack(t);
         }
       });
     });
   }
 },[localStream]);

 useEffect(()=>{screenStreamRef.current=screenStream;},[screenStream]);

 async function createOffer(id:string){
   const pc=ensurePeer(id);
   const offer=await pc.createOffer();
   await pc.setLocalDescription(offer);
   send({type:'offer',target_id:id,offer});
 }

 function dropPeer(id:string){
   peers.current[id]?.close();
   delete peers.current[id];
   setRemoteStreams(s=>{const n={...s};delete n[id];return n;});
   setRemoteStates(s=>{const n={...s};delete n[id];return n;});
 }

 function cleanup(){
   Object.keys(peers.current).forEach(k=>peers.current[k].close());
   peers.current={};
   const socket=ws.current;
   ws.current=null;
   if(socket) socket.close();
   localStreamRef.current?.getTracks().forEach(t=>t.stop());
   screenStreamRef.current?.getTracks().forEach(t=>t.stop());
   localStreamRef.current=null;
   screenStreamRef.current=null;
   recognition.current?.stop?.();
   recognition.current=null;
   setLocalStream(null);
   setScreenStream(null);
   setRemoteStreams({});
   setRemoteStates({});
 }

 async function toggleMic(){
   const next=!mic;
   setMic(next);
   localStream?.getAudioTracks().forEach(t=>t.enabled=next);
   send({type:'media-state',kind:'audio',enabled:next});
 }

 async function toggleCamera(){
   const next=!camera;
   setCamera(next);
   localStream?.getVideoTracks().forEach(t=>t.enabled=next);
   send({type:'media-state',kind:'video',enabled:next});
 }

 async function toggleScreen(){
   if(screenStream){await stopScreen();return;}
   try{
     const s=await navigator.mediaDevices.getDisplayMedia({video:true,audio:false});
     setScreenStream(s);
     if(screenVideo.current) screenVideo.current.srcObject=s;
     const track=s.getVideoTracks()[0];
     Object.keys(peers.current).forEach(k=>{
       const pc=peers.current[k];
       const sender=pc.getSenders().find(x=>x.track?.kind==='video');
       if(sender) sender.replaceTrack(track);
     });
     track.onended=()=>stopScreen();
     setSharing(true);
     send({type:'screen-state',enabled:true});
   }catch{}
 }

 async function stopScreen(){
   const cameraTrack=localStream?.getVideoTracks()[0];
   Object.keys(peers.current).forEach(k=>{
     const pc=peers.current[k];
     const sender=pc.getSenders().find(x=>x.track?.kind==='video');
     if(sender&&cameraTrack) sender.replaceTrack(cameraTrack);
   });
   screenStream?.getTracks().forEach(t=>t.stop());
   setScreenStream(null);
   setSharing(false);
   send({type:'screen-state',enabled:false});
 }

 async function leave(endHost=false){
   setBusy(true);
   try{
     if(endHost&&isHost) await api(`/api/calls/${callId}/end`,{method:'POST'});
     else await api(`/api/calls/${callId}/leave`,{method:'POST'});
   }catch{}
   cleanup();
   router.push('/study-rooms');
 }

 async function safety(action:'block'|'report'){
   if(!selectedSafety) return;
   setBusy(true);
   try{
     await api(`/api/calls/${callId}/safety`,{method:'POST',body:JSON.stringify({target_user_id:selectedSafety,action,reason:action==='report'?'Classroom safety incident':''})});
     cleanup();
     router.push('/study-rooms');
   }catch(e:any){
     setStatus(e.message||'Safety action failed.');
   }finally{
     setBusy(false);
     setShowSafety(false);
   }
 }

 function startCaptions(){
   const SR=(window as any).SpeechRecognition||(window as any).webkitSpeechRecognition;
   if(!SR){setStatus('Live speech recognition is not supported in this browser.');return;}
   const r=new SR();
   r.continuous=true;
   r.interimResults=true;
   r.lang='en-US';
   r.onresult=(e:any)=>{
     let text='';
     for(let i=e.resultIndex;i<e.results.length;i++) text+=e.results[i][0].transcript;
     setCaption(text);
   };
   r.onerror=()=>setCaptionsOn(false);
   r.onend=()=>{if(captionsOn)try{r.start();}catch{}};
   recognition.current=r;
   r.start();
   setCaptionsOn(true);
 }

 function stopCaptions(){
   recognition.current?.stop?.();
   recognition.current=null;
   setCaptionsOn(false);
   setCaption('');
 }

 function toggleCaptions(){
   captionsOn ? stopCaptions() : startCaptions();
 }

 function sendReaction(value:string){
   send({type:'reaction',value});
   setReaction(`${me}:${value}`);
   window.setTimeout(()=>setReaction(''),900);
 }

 function hostCommand(command:'mute'|'camera-off'|'end'){
   send({type:'host-command',command});
   if(command==='end') leave(true);
 }

 function copyMeetingLink(){
   if(typeof window==='undefined') return;
   const url=window.location.href;
   navigator.clipboard.writeText(url).then(()=>{
     setCopied(true);
     setTimeout(()=>setCopied(false),2000);
   });
 }

 function sendChat(e?:React.FormEvent){
   if(e) e.preventDefault();
   const text=chatInput.trim();
   if(!text) return;
   const now=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
   send({type:'chat-message',value:text});
   setChatMessages(prev=>[...prev,{id:Math.random().toString(36).slice(2),sender_id:me||'You',text,time:now,isMe:true}]);
   setChatInput('');
 }

 return (
   <div className="call-shell">
     <header className="call-topbar">
       <div>
         <span className="eyebrow">LYCEUM LIVE CLASSROOM</span>
         <h1>{call?.title||'Global Study Session'}</h1>
         <div style={{display:'flex',gap:10,alignItems:'center',marginTop:4,flexWrap:'wrap'}}>
           <button className={`meeting-code-btn ${copied?'copied':''}`} onClick={copyMeetingLink} title="Click to copy full join link">
             <span>{copied ? '✓ Meeting Link Copied!' : '🔗 Copy Meeting Link (Share like Zoom)'}</span>
           </button>
           {currentTime&&<span className="time-pill">🕒 {currentTime}</span>}
           <small>{call?.kind==='class'?'Educator Class (up to 6)':'Direct Study Peer'} · {connected?'Connected':'Connecting…'}</small>
         </div>
       </div>
       <div className="call-security">
         <span>● End-to-End Media</span>
         <span>◈ 0 Server Logging</span>
         <span>⌁ 100% Free Access</span>
       </div>
     </header>

     <div className="call-body-wrap">
       <main className="call-stage">
         {presenterId ? (
           <div className="call-presentation-container">
             <div className="presentation-main">
               <div className="presentation-badge">
                 <span>▣</span> {presenterId===me?'You are presenting screen':`@${presenterId} is presenting screen`}
               </div>
               {presenterId===me ? (
                 <video ref={el=>{screenVideo.current=el;if(el&&screenStream)el.srcObject=screenStream;}} autoPlay playsInline muted />
               ) : (
                 <video ref={el=>{if(el&&remoteStreams[presenterId])el.srcObject=remoteStreams[presenterId];}} autoPlay playsInline />
               )}
             </div>
             <div className="presentation-strip">
               <div className="video-tile local">
                 <video ref={el=>{localVideo.current=el;if(el&&localStream)el.srcObject=localStream;}} autoPlay playsInline muted style={{display: camera ? 'block' : 'none'}} />
                {!camera && (
                  <div style={{display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',height:'100%',background:'#0b1120',color:'#94a3b8',gap:12,padding:20}}>
                    <div style={{width:80,height:80,borderRadius:'50%',background:'linear-gradient(135deg,#38bdf8,#6366f1)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:38,boxShadow:'0 0 25px rgba(56,189,248,0.4)'}}>
                      🎧
                    </div>
                    <span style={{fontSize:15,fontWeight:700,color:'#f8fafc'}}>Audio Classroom Call</span>
                    <span style={{fontSize:12,color: mic ? '#34d399' : '#f87171',background:'rgba(255,255,255,0.06)',padding:'3px 10px',borderRadius:12}}>
                      {mic ? '● Microphone Active' : '🔇 Muted'}
                    </span>
                  </div>
                )}
                 <div className="video-overlay"><b>You</b><span>{mic?'🎙':'🔇'}</span></div>
                 <div className="you-badge">YOU</div>
               </div>
               {visibleParticipants.map(p=>(
                 <VideoTile key={p.user_id} participant={p} stream={remoteStreams[p.user_id]} state={remoteStates[p.user_id]} register={el=>{remoteVideo.current[p.user_id]=el;if(el&&remoteStreams[p.user_id])el.srcObject=remoteStreams[p.user_id];}} onSafety={()=>{setSelectedSafety(p.user_id);setShowSafety(true);}} />
               ))}
             </div>
           </div>
         ) : (
           <div className={`video-grid count-${Math.max(1,visibleParticipants.length+1)}`}>
             <div className="video-tile local">
               <video ref={el=>{localVideo.current=el;if(el&&localStream)el.srcObject=localStream;}} autoPlay playsInline muted />
               <div className="video-overlay">
                 <b>You {hand&&'✋'}</b>
                 <span>{mic?'Mic on':'Mic off'} · {camera?'Camera on':'Audio Mode (Camera off)'}</span>
               </div>
               <div className="you-badge">YOU</div>
             </div>
             {visibleParticipants.map(p=>(
               <VideoTile key={p.user_id} participant={p} stream={remoteStreams[p.user_id]} state={remoteStates[p.user_id]} register={el=>{remoteVideo.current[p.user_id]=el;if(el&&remoteStreams[p.user_id])el.srcObject=remoteStreams[p.user_id];}} onSafety={()=>{setSelectedSafety(p.user_id);setShowSafety(true);}} />
             ))}
           </div>
         )}

         {reaction&&<div className="floating-reaction">{reaction.split(':')[1]||'✦'}</div>}
         {caption&&<div className="live-caption">{caption}</div>}
       </main>

       {/* Google Meet Style Side Drawers */}
       {activeDrawer==='chat'&&(
         <aside className="call-drawer">
           <div className="drawer-head">
             <h3>💬 In-Call Chat</h3>
             <button className="drawer-close" onClick={()=>setActiveDrawer(null)}>✕</button>
           </div>
           <div className="drawer-content">
             {chatMessages.length===0?(
               <p style={{color:'rgba(255,255,255,.4)',fontSize:13,textAlign:'center',marginTop:40}}>Messages sent here are visible to everyone in this classroom.</p>
             ):(
               chatMessages.map(m=>(
                 <div key={m.id} className={`drawer-chat-bubble ${m.isMe?'mine':'theirs'}`}>
                   {!m.isMe&&<span className="bubble-sender">@{m.sender_id}</span>}
                   <div className="bubble-text">{m.text}</div>
                   <span className="bubble-time">{m.time}</span>
                 </div>
               ))
             )}
           </div>
           <form className="drawer-input-row" onSubmit={sendChat}>
             <input type="text" placeholder="Send a message to everyone…" value={chatInput} onChange={e=>setChatInput(e.target.value)} />
             <button type="submit" disabled={!chatInput.trim()}>Send</button>
           </form>
         </aside>
       )}

       {activeDrawer==='people'&&(
         <aside className="call-drawer">
           <div className="drawer-head">
             <h3>👥 Participants ({participants.length})</h3>
             <button className="drawer-close" onClick={()=>setActiveDrawer(null)}>✕</button>
           </div>
           <div className="drawer-content">
             <div className="people-row">
               <div className="people-info">
                 <div className="people-avatar">Y</div>
                 <div>
                   <div className="people-name">You {isHost&&'(Host)'}</div>
                   <small style={{color:'rgba(255,255,255,.45)',fontSize:11}}>@{me||'connecting'}</small>
                 </div>
               </div>
               <div className="people-badges">
                 <span className="people-badge">{mic?'🎙 On':'🔇 Off'}</span>
                 <span className="people-badge">{camera?'◉':'◌'}</span>
               </div>
             </div>
             {visibleParticipants.map(p=>(
               <div key={p.user_id} className="people-row">
                 <div className="people-info">
                   <div className="people-avatar">{p.user_id.slice(0,1).toUpperCase()}</div>
                   <div>
                     <div className="people-name">@{p.user_id}</div>
                     {p.user_id===call?.host_id&&<span className="people-badge host">Host</span>}
                   </div>
                 </div>
                 <div className="people-badges">
                   {remoteStates[p.user_id]?.hand&&<span>✋</span>}
                   <span className="people-badge">{remoteStates[p.user_id]?.audio===false?'🔇':'🎙'}</span>
                   <button className="tile-safety" style={{position:'static',width:26,height:26,fontSize:14}} onClick={()=>{setSelectedSafety(p.user_id);setShowSafety(true);}}>⋯</button>
                 </div>
               </div>
             ))}
           </div>
         </aside>
       )}
     </div>

     {/* Google Meet Bottom Controls Bar */}
     <footer className="call-controls">
       <div className="control-cluster">
         <button className={`call-control ${mic?'':'danger'}`} onClick={toggleMic} title="Microphone">
           {mic?'🎙':'🔇'}<small>{mic?'Mute':'Unmute'}</small>
         </button>
         <button className={`call-control ${camera?'':'danger'}`} onClick={toggleCamera} title="Camera">
           {camera?'◉':'◌'}<small>{camera?'Camera':'Camera off'}</small>
         </button>
         <button className={`call-control ${sharing?'active':''}`} onClick={toggleScreen} title="Share Screen">
           ▣<small>{sharing?'Stop Share':'Share'}</small>
         </button>
         <button className={`call-control ${captionsOn?'active':''}`} onClick={toggleCaptions} title="Live Captions">
           CC<small>Captions</small>
         </button>
         <button className={`call-control ${hand?'active':''}`} onClick={()=>{const n=!hand;setHand(n);send({type:'raise-hand',enabled:n});}}>
           ✋<small>{hand?'Lower':'Raise hand'}</small>
         </button>
         <div className="reaction-menu">
           <button className="call-control">☺<small>React</small></button>
           <div className="reaction-pop">
             <button onClick={()=>sendReaction('👍')}>👍</button>
             <button onClick={()=>sendReaction('👏')}>👏</button>
             <button onClick={()=>sendReaction('❤️')}>❤️</button>
             <button onClick={()=>sendReaction('💡')}>💡</button>
             <button onClick={()=>sendReaction('🙌')}>🙌</button>
           </div>
         </div>
       </div>

       <div className="control-cluster right">
         <button className={`call-control ${activeDrawer==='chat'?'active':''}`} onClick={()=>{setActiveDrawer(activeDrawer==='chat'?null:'chat');setUnreadChat(0);}}>
           💬<small>Chat{unreadChat>0?` (${unreadChat})`:''}</small>
         </button>
         <button className={`call-control ${activeDrawer==='people'?'active':''}`} onClick={()=>setActiveDrawer(activeDrawer==='people'?null:'people')}>
           👥<small>People ({participants.length})</small>
         </button>
         {isHost&&call?.kind==='class'&&(
           <>
             <button className="call-control" onClick={()=>hostCommand('mute')} title="Mute everyone in class">
               🔇<small>Mute all</small>
             </button>
             <button className="call-control" onClick={()=>hostCommand('camera-off')} title="Turn all cameras off">
               ◌<small>Cam off</small>
             </button>
           </>
         )}
         <button className="call-control safety" onClick={()=>{setSelectedSafety(visibleParticipants[0]?.user_id||'');setShowSafety(true);}}>
           ⚑<small>Safety</small>
         </button>
         <button className="end-call" disabled={busy} onClick={()=>leave(isHost)}>
           End call
         </button>
       </div>
     </footer>

     <div className="call-footer-note">
       Free Global Knowledge OS · Secure WebRTC peer-to-peer media · No credit card · Accessible worldwide
     </div>

     {showSafety&&(
       <div className="modal-backdrop">
         <div className="safety-modal card">
           <span className="eyebrow">SAFETY & INTEGRITY CENTER</span>
           <h2>Protect your learning space</h2>
           <p>Blocking immediately prevents future calls and messaging with this account. Reporting forwards encrypted room logs to Lyceum moderation for review.</p>
           <select className="select" value={selectedSafety} onChange={e=>setSelectedSafety(e.target.value)}>
             <option value="">Select participant</option>
             {visibleParticipants.map(p=>(
               <option key={p.user_id} value={p.user_id}>@{p.user_id}</option>
             ))}
           </select>
           <div className="button-row">
             <button className="btn btn-ghost" onClick={()=>setShowSafety(false)}>Cancel</button>
             <button className="btn btn-ghost" disabled={!selectedSafety||busy} onClick={()=>safety('block')}>Block User</button>
             <button className="btn btn-primary" disabled={!selectedSafety||busy} onClick={()=>safety('report')}>Report & Block</button>
           </div>
         </div>
       </div>
     )}
   </div>
 );
}

function VideoTile({participant,stream,state,register,onSafety}:{participant:Participant;stream?:MediaStream;state?:{audio:boolean;video:boolean;screen:boolean;hand:boolean};register:(el:HTMLVideoElement|null)=>void;onSafety:()=>void}){
 return (
   <div className="video-tile remote">
     <video ref={register} autoPlay playsInline />
     <div className="video-overlay">
       <b>@{participant.user_id}</b>
       <span>
         {state?.hand?'✋ Raised · ':''}
         {state?.audio===false?'🔇 Mic off · ':''}
         {state?.screen?'▣ Sharing screen':''}
       </span>
     </div>
     <button className="tile-safety" onClick={onSafety}>⋯</button>
     {!stream&&<div className="connecting-tile"><i/>Joining media…</div>}
   </div>
 );
}
