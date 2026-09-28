'use client';

import { useEffect, useRef, useState } from 'react';
import { api } from '../../lib/api';

const RTC_URL = 'https://api.openai.com/v1/realtime/calls';

type Caps = {provider:string;model:string;native_speech_to_speech:boolean;full_duplex:boolean;barge_in:boolean;emotion_perception:boolean;pronunciation_diagnostics:boolean;socratic_pacing:boolean;whiteboard_sync:boolean;latency_target_ms:number};

export default function VoiceTeacherPage(){
  const [caps,setCaps]=useState<Caps|null>(null); const [status,setStatus]=useState('Ready'); const [talking,setTalking]=useState(false); const [error,setError]=useState(''); const [emotion,setEmotion]=useState('Listening'); const [transcript,setTranscript]=useState(''); const [board,setBoard]=useState('');
  const pcRef=useRef<RTCPeerConnection|null>(null); const dcRef=useRef<RTCDataChannel|null>(null); const audioRef=useRef<HTMLAudioElement|null>(null); const audioCtxRef=useRef<AudioContext|null>(null); const streamRef=useRef<MediaStream|null>(null); const analyserRef=useRef<AnalyserNode|null>(null); const rafRef=useRef<number|undefined>(undefined); const t0=useRef(0);

  useEffect(()=>{ api<Caps>('/api/voice/level7/capabilities').then(setCaps).catch(()=>{}); return ()=>stop(); },[]);

  async function start(){
    setError(''); setStatus('Preparing realtime voice…');
    try{
      const session:any=await api('/api/voice/level7/session',{method:'POST'});
      const pc=new RTCPeerConnection(); pcRef.current=pc;
      const audio=document.createElement('audio'); audio.autoplay=true; audioRef.current=audio;
      pc.ontrack=e=>{audio.srcObject=e.streams[0]; setTalking(true);};
      pc.onconnectionstatechange=()=>{ if(pc.connectionState==='connected') setStatus('Live • full duplex'); if(['failed','closed','disconnected'].includes(pc.connectionState)) setStatus('Disconnected'); };
      const dc=pc.createDataChannel('oai-events'); dcRef.current=dc;
      dc.onmessage=e=>{ try{ const m=JSON.parse(e.data); if(m.type?.includes('transcript')) { const text=m.delta||m.transcript||m.text; if(text) setTranscript(text); } if(m.type==='response.audio_transcript.delta' && m.delta){setTranscript(prev=>prev+m.delta);} }catch{} };
      const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}}); streamRef.current=stream;
      stream.getTracks().forEach(t=>pc.addTrack(t,stream));
      const ctx=new AudioContext(); audioCtxRef.current=ctx; const src=ctx.createMediaStreamSource(stream); const analyser=ctx.createAnalyser(); analyser.fftSize=1024; src.connect(analyser); analyserRef.current=analyser;
      monitorAudio();
      const offer=await pc.createOffer(); await pc.setLocalDescription(offer); t0.current=performance.now();
      const response=await fetch(RTC_URL,{method:'POST',headers:{Authorization:`Bearer ${session.client_secret}`,'Content-Type':'application/sdp'},body:offer.sdp});
      if(!response.ok) throw new Error(`Realtime connection failed (${response.status}).`);
      await pc.setRemoteDescription({type:'answer',sdp:await response.text()});
    }catch(e:any){setError(e.message||'Could not start voice teacher.'); setStatus('Not connected'); stop();}
  }
  function monitorAudio(){ const a=analyserRef.current; if(!a) return; const data=new Uint8Array(a.fftSize); a.getByteTimeDomainData(data); let sum=0; for(const x of data){const v=(x-128)/128; sum+=v*v;} const rms=Math.sqrt(sum/data.length); setEmotion(rms>.12?'Engaged voice':rms>.045?'Speaking':'Listening'); rafRef.current=requestAnimationFrame(monitorAudio); }
  function stop(){ if(rafRef.current) cancelAnimationFrame(rafRef.current); rafRef.current=undefined; streamRef.current?.getTracks().forEach(t=>t.stop()); streamRef.current=null; dcRef.current?.close(); dcRef.current=null; pcRef.current?.close(); pcRef.current=null; audioCtxRef.current?.close().catch(()=>{}); audioCtxRef.current=null; if(audioRef.current) audioRef.current.srcObject=null; setTalking(false); setStatus('Ready'); }
  function sendBoard(){ if(!dcRef.current || dcRef.current.readyState!=='open' || !board.trim()) return; const event={type:'conversation.item.create',item:{type:'message',role:'user',content:[{type:'input_text',text:`Whiteboard note: ${board.trim()}`} ]}}; dcRef.current.send(JSON.stringify(event)); dcRef.current.send(JSON.stringify({type:'response.create'})); setBoard(''); }

  return <div className="page-stack">
    <section className="card hero-card"><div><span className="eyebrow">LEVEL 7 · VOICE TEACHER</span><h2>Talk to Lyceum like a real teacher.</h2><p>Native realtime speech, interruption handling, adaptive pacing, pronunciation coaching and live whiteboard context.</p></div><button className="btn btn-primary" onClick={talking?stop:start}>{talking?'Stop voice':'Start voice'}</button></section>
    <section className="metric-grid"><article className="metric-card card"><small>Connection</small><strong>{status}</strong><span>{caps?.model||'Realtime model'}</span></article><article className="metric-card card"><small>Voice state</small><strong>{emotion}</strong><span>Local acoustic signal</span></article><article className="metric-card card"><small>Duplex</small><strong>{caps?.full_duplex?'ON':'OFF'}</strong><span>Barge-in ready</span></article><article className="metric-card card"><small>Latency target</small><strong>&lt; {caps?.latency_target_ms||300}ms</strong><span>Target, not guaranteed</span></article></section>
    <section className="home-grid wide-first"><article className="dashboard-card card"><div className="section-head"><div><span className="eyebrow">LIVE TRANSCRIPT</span><h3>Conversation</h3></div></div><div className="voice-wave" aria-label="voice activity"><span/><span/><span/><span/><span/><span/><span/></div><div className="resource"><p>{transcript||'Start speaking. You can interrupt Lyceum at any time.'}</p></div>{error&&<div className="resource notice">{error}</div>}</article>
    <article className="dashboard-card card"><div className="section-head"><div><span className="eyebrow">WHITEBOARD SYNC</span><h3>Send a concept to the board</h3></div></div><textarea className="input" rows={6} value={board} onChange={e=>setBoard(e.target.value)} placeholder="Example: Draw F = ma and label the force vector."/><button className="btn btn-primary" onClick={sendBoard} disabled={!talking||!board.trim()}>Send to live teacher</button></article></section>
    <section className="card"><span className="eyebrow">LEVEL 7 STACK</span><div className="stack-list"><div className="event-row"><div><b>Native speech-to-speech</b><small>No app-level transcript required for the realtime turn.</small></div><span>✓</span></div><div className="event-row"><div><b>Barge-in</b><small>Server VAD + interruption-aware response flow.</small></div><span>✓</span></div><div className="event-row"><div><b>Pedagogy pacing</b><small>Teacher instructions control pauses, pace and Socratic questioning.</small></div><span>✓</span></div><div className="event-row"><div><b>Acoustic state</b><small>Browser-side voice activity signal; not a clinical emotion diagnosis.</small></div><span>✓</span></div></div></section>
  </div>
}
