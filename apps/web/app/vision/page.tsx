'use client';
import {useEffect, useMemo, useRef, useState} from 'react';
import Link from 'next/link';
import {api, apiBase} from '../../lib/api';

type Result = any;

export default function VisionLab(){
  const [file,setFile]=useState<File|null>(null);
  const [question,setQuestion]=useState('Check my work step by step. Identify any visual or mathematical mistake and explain it simply.');
  const [busy,setBusy]=useState(false);
  const [result,setResult]=useState<Result|null>(null);
  const [capabilities,setCapabilities]=useState<string[]>([]);
  const input=useRef<HTMLInputElement>(null);

  useEffect(()=>{api('/api/vision/level6/capabilities').then((r:any)=>setCapabilities(r.capabilities||[])).catch(()=>{});},[]);

  const checks=useMemo(()=>result?.deterministic_checks||{},[result]);
  async function analyze(){
    if(!file || busy)return;
    setBusy(true); setResult(null);
    try{
      const fd=new FormData(); fd.append('file',file); fd.append('question',question);
      const r=await fetch(`${apiBase()}/api/vision/level6/analyze`,{method:'POST',credentials:'include',body:fd});
      const d=await r.json();
      if(!r.ok) throw new Error(d.detail||'Vision analysis failed');
      setResult(d);
    }catch(e:any){setResult({error:e.message||'Vision analysis unavailable.'});}
    finally{setBusy(false);}
  }

  return <div className="grid" style={{gap:16}}>
    <section className="hero" style={{padding:'28px 30px'}}>
      <div>
        <div className="eyebrow">LYCEUM AI · LEVEL 6</div>
        <h2>Vision & Diagram Understanding</h2>
        <p>Upload a notebook page, handwritten solution, graph, geometry figure, physics FBD, circuit, or chemistry structure. Lyceum combines image preprocessing, OCR, visual reasoning, and deterministic checks.</p>
      </div>
      <div className="card" style={{color:'#152033',minWidth:180}}><b>16</b><p className="muted">multimodal capabilities</p><Link className="badge" href="/tutor">Back to AI Tutor →</Link> <Link className="badge" href="/camera-canvas" style={{marginLeft:8}}>Paper → Interactive Canvas →</Link></div>
    </section>

    <div className="grid grid-2">
      <section className="card">
        <div className="eyebrow">VISUAL INPUT</div>
        <h3 style={{margin:'6px 0 16px'}}>Bring the page to Lyceum</h3>
        <input ref={input} hidden type="file" accept="image/*" onChange={e=>setFile(e.target.files?.[0]||null)}/>
        <button className="btn btn-brand" onClick={()=>input.current?.click()}>{file?'Change image':'Choose notebook / diagram'}</button>
        {file&&<div className="resource" style={{marginTop:12}}><b>{file.name}</b><small className="muted" style={{display:'block'}}>{Math.round(file.size/1024)} KB · {file.type||'image'}</small></div>}
        <label className="label" style={{display:'block',marginTop:18}}>What should Lyceum inspect?</label>
        <textarea className="input" style={{marginTop:8,minHeight:120,resize:'vertical'}} value={question} onChange={e=>setQuestion(e.target.value)} />
        <button className="btn btn-ghost" style={{marginTop:12,width:'100%'}} disabled={!file||busy} onClick={analyze}>{busy?'Analyzing image…':'Analyze with Level 6'}</button>
        <div className="resource" style={{marginTop:14}}><b>What is checked</b><div className="grid" style={{marginTop:8}}>{capabilities.slice(0,8).map(x=><div key={x} className="row" style={{padding:'7px 0'}}><span>{x.replaceAll('_',' ')}</span><span className="badge">ON</span></div>)}</div></div>
      </section>

      <section className="card">
        <div className="eyebrow">ANALYSIS</div>
        {!result&&<div className="resource" style={{marginTop:10}}><b>Waiting for an image</b><p className="muted">The result will separate visual extraction from deterministic math/physics/chemistry checks so the tutor can show evidence and uncertainty.</p></div>}
        {result?.error&&<div className="notice resource" style={{marginTop:10}}>{result.error}</div>}
        {result&&!result.error&&<>
          <div className="grid grid-2" style={{marginTop:10}}>
            <div className="resource"><small className="muted">Document</small><div style={{marginTop:5}}><b>{result.document_type||'unknown'}</b></div></div>
            <div className="resource"><small className="muted">Vision confidence</small><div style={{marginTop:5}}><b>{Math.round((Number(result.confidence)||0)*100)}%</b></div></div>
          </div>
          {result.answer&&<div className="resource" style={{marginTop:12}}><b>Lyceum's explanation</b><p style={{whiteSpace:'pre-wrap'}}>{result.answer}</p></div>}
          {Array.isArray(result.steps)&&result.steps.length>0&&<div className="resource" style={{marginTop:12}}><b>Step-by-step audit</b>{result.steps.map((s:any,i:number)=><div className="row" key={i} style={{padding:'9px 0',alignItems:'flex-start'}}><span><b>Step {s.index||i+1}</b><br/><span className="muted">{s.content}</span>{s.reason&&<small className="muted" style={{display:'block',marginTop:4}}>{s.reason}</small>}</span><span className="badge">{s.status||'uncertain'}</span></div>)}</div>}
          {Object.keys(checks).length>0&&<div className="resource" style={{marginTop:12}}><b>Deterministic checks</b>
            <div className="grid" style={{marginTop:8,gap:8}}>
              {checks.geometry&&<div className="row"><span>Geometry</span><span className="badge">{checks.geometry.points_count} points</span></div>}
              {checks.physics_fbd&&<div className="row"><span>FBD net force</span><span className="badge">{Number(checks.physics_fbd.net_magnitude||0).toFixed(3)}</span></div>}
              {checks.graph&&<div className="row"><span>Graph slope</span><span className="badge">{checks.graph.computed_slope_from_first_pair==null?'—':Number(checks.graph.computed_slope_from_first_pair).toFixed(4)}</span></div>}
              {checks.chemistry&&<div className="row"><span>Chemistry structure</span><span className="badge">{checks.chemistry.valid==null?'Not inferred':checks.chemistry.valid?'Valid SMILES':'Invalid SMILES'}</span></div>}
            </div>
          </div>}
          {result.extracted_text?.length>0&&<div className="resource" style={{marginTop:12}}><b>Extracted text</b><p className="muted" style={{whiteSpace:'pre-wrap'}}>{result.extracted_text.map((x:any)=>x.text).join('\n')}</p></div>}
          {result.uncertainties?.length>0&&<div className="notice resource" style={{marginTop:12}}><b>Uncertainty</b><p className="muted">{result.uncertainties.join(' ')}</p></div>}
        </>}
      </section>
    </div>
  </div>;
}
