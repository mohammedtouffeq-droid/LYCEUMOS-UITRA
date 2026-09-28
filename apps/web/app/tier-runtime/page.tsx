'use client'
import {useEffect,useRef,useState} from 'react'
import {checkLocalModel} from '../../lib/onDeviceRuntime'
import {localSpeechAvailability,createLocalRecognition} from '../../lib/localSpeech'

const API=process.env.NEXT_PUBLIC_API_BASE||''

function EquationPlayground(){
 const canvas=useRef<HTMLCanvasElement|null>(null); const [expr,setExpr]=useState('y = a*x^2 + b'); const [a,setA]=useState(1); const [b,setB]=useState(0)
 useEffect(()=>{const c=canvas.current;if(!c)return;const ctx=c.getContext('2d');if(!ctx)return;const w=c.width=760,h=c.height=360;ctx.clearRect(0,0,w,h);ctx.translate(w/2,h/2);ctx.scale(34,-34);ctx.lineWidth=.04;ctx.beginPath();ctx.moveTo(-w/68,0);ctx.lineTo(w/68,0);ctx.moveTo(0,-h/68);ctx.lineTo(0,h/68);ctx.stroke();ctx.beginPath();for(let i=-11;i<=11;i+=.05){const y=a*i*i+b;if(i===-11)ctx.moveTo(i,y);else ctx.lineTo(i,y)}ctx.stroke()},[a,b])
 return <section className="card"><h2>Dynamic Equation Playground</h2><input value={expr} onChange={e=>setExpr(e.target.value)}/><canvas ref={canvas} style={{width:'100%',background:'rgba(255,255,255,.04)',borderRadius:12}}/><div style={{display:'grid',gap:8}}><label>a: {a.toFixed(1)} <input type="range" min="-2" max="2" step=".1" value={a} onChange={e=>setA(+e.target.value)}/></label><label>b: {b.toFixed(1)} <input type="range" min="-5" max="5" step=".5" value={b} onChange={e=>setB(+e.target.value)}/></label></div></section>
}
function CodePlayground(){
 const [code,setCode]=useState('const x = 2; const y = 3; console.log(x + y);'); const [out,setOut]=useState('')
 const run=()=>{try{if(code.length>6000)throw new Error('Code is too long.');if(/(?:fetch|XMLHttpRequest|WebSocket|import\s|require\s|document\.|window\.|localStorage|sessionStorage|eval\s*\()/i.test(code))throw new Error('Network, storage and DOM access are blocked.');const logs:string[]=[];const safeConsole={log:(...a:any[])=>logs.push(a.map(x=>typeof x==='string'?x:JSON.stringify(x)).join(' ')),error:(...a:any[])=>logs.push('ERROR '+a.join(' '))};new Function('console',`"use strict";${code}`)(safeConsole);setOut(logs.join('\n')||'Executed successfully.')}catch(e){setOut(String(e))}}
 return <section className="card"><h2>Dynamic Code Playground</h2><textarea rows={9} value={code} onChange={e=>setCode(e.target.value)}/><button onClick={run}>Run sandbox preview</button><pre>{out}</pre></section>
}
function VoiceInput(){
 const [text,setText]=useState('');const [on,setOn]=useState(false);const [status,setStatus]=useState('');const rec=useRef<any>(null)
 const start=async()=>{try{const a=await localSpeechAvailability('en-IN');setStatus(a.message);rec.current=createLocalRecognition('en-IN',setText,()=>setOn(false));setOn(true)}catch(e){setStatus(String(e))}}
 return <section className="card"><h2>Voice Runtime</h2><button onClick={()=>on?rec.current?.stop():start()}>{on?'Stop listening':'Start local voice input'}</button><p>{status}</p><p>{text||'Try saying: “Wait, what?”'}</p></section>
}
function LocalModel(){const [s,setS]=useState('Checking…');useEffect(()=>{checkLocalModel().then(x=>setS(x.message))},[]);return <section className="card"><h2>On-device AI</h2><p>{s}</p><small>Uses a local quantized ONNX model when the licensed model artifact is installed.</small></section>}
export default function TierRuntime(){useEffect(()=>{if('serviceWorker'in navigator) navigator.serviceWorker.register('/sw.js').catch(()=>{})},[]);return <main style={{padding:24,maxWidth:900,margin:'0 auto'}}><h1>Lyceum Live Runtime</h1><p>Interactive equation/code, voice input and PWA runtime.</p><EquationPlayground/><CodePlayground/><VoiceInput/><LocalModel/></main>}
