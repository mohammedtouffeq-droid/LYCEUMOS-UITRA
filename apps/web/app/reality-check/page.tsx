'use client';
import {useState} from 'react';
import {api} from '../../lib/api';

export default function RealityCheckPage(){
  const [topic,setTopic]=useState(''); const [check,setCheck]=useState<any>(null); const [answer,setAnswer]=useState('');
  const [confidence,setConfidence]=useState(50); const [result,setResult]=useState<any>(null); const [busy,setBusy]=useState(false);
  async function start(){setBusy(true);setResult(null);try{setCheck(await api('/api/reality-check/start',{method:'POST',body:JSON.stringify({topic,source:'completion'})}));}finally{setBusy(false)}}
  async function submit(){if(!check)return;setBusy(true);try{setResult(await api(`/api/reality-check/${check.id}/submit`,{method:'POST',body:JSON.stringify({answer,confidence,time_spent_seconds:45})}));}finally{setBusy(false)}}
  return <main style={{maxWidth:760,margin:'0 auto',padding:32}}><h1>🧠 AI Reality Check</h1>
    <p>Finish a topic? Prove you understood it. This is a short conceptual check, not a memory of whether you clicked “complete”.</p>
    {!check && <section><input value={topic} onChange={e=>setTopic(e.target.value)} placeholder="Topic / chapter" style={{width:'100%',padding:12}}/><button disabled={!topic||busy} onClick={start} style={{marginTop:12,padding:12}}>Start 45-second check</button></section>}
    {check && !result && <section><p><b>{check.question}</b></p><textarea value={answer} onChange={e=>setAnswer(e.target.value)} placeholder="Explain it in your own words…" rows={8} style={{width:'100%',padding:12}}/><label>Confidence: {confidence}% <input type="range" min="0" max="100" value={confidence} onChange={e=>setConfidence(Number(e.target.value))}/></label><p>⏱️ Suggested limit: 45 seconds</p><button disabled={!answer||busy} onClick={submit} style={{padding:12}}>Prove understanding</button></section>}
    {result && <section><h2>{result.passed?'✅ Understanding verified':'🔧 Gap detected'}</h2><p>Score: <b>{result.score}/100</b></p><p>{result.feedback}</p><p>Next step: <b>{result.next_step}</b></p></section>}
  </main>
}
