'use client';
import {useState} from 'react';

const API=process.env.NEXT_PUBLIC_API_BASE_URL||'http://localhost:8000';
export default function VerificationPlayground(){
  const [mode,setMode]=useState('math'); const [input,setInput]=useState('x + 2 = 5'); const [out,setOut]=useState<any>(null); const [busy,setBusy]=useState(false);
  async function run(){setBusy(true);setOut(null);try{
    const body=mode==='math'?{expression:input}:mode==='steps'?{steps:input.split('\n').filter(Boolean)}:mode==='physics'?{law:'newton_second_law',variables:{force:10,mass:2,acceleration:Number(input)}}:mode==='code'?{code:input,language:'python'}:{expression:input};
    const path=mode==='math'?'math/expression':mode==='steps'?'math/steps':mode==='physics'?'physics':mode==='code'?'code/run':'math/expression';
    const r=await fetch(`${API}/api/ai-tutor/verification/${path}`,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'include',body:JSON.stringify(body)}); setOut(await r.json());
  }catch(e){setOut({status:'error',message:String(e)})}finally{setBusy(false)}}
  return <main className="page-shell"><section className="panel" style={{maxWidth:900,margin:'40px auto'}}><h1>Lyceum Verification Lab</h1><p>AI proposes. Deterministic engines verify.</p><div style={{display:'flex',gap:8,flexWrap:'wrap',margin:'20px 0'}}>{['math','steps','physics','code'].map(x=><button key={x} onClick={()=>setMode(x)}>{x}</button>)}</div><textarea value={input} onChange={e=>setInput(e.target.value)} rows={mode==='steps'||mode==='code'?10:4} style={{width:'100%'}}/><button onClick={run} disabled={busy} style={{marginTop:12}}>{busy?'Verifying…':'Run verification'}</button>{out&&<pre style={{whiteSpace:'pre-wrap',marginTop:20}}>{JSON.stringify(out,null,2)}</pre>}</section></main>
}
