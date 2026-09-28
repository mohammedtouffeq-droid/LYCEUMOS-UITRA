'use client'
import {useSearchParams} from 'next/navigation'
import {useMemo} from 'react'
export default function SharePage(){
 const p=useSearchParams(); const title=p.get('title')||'Shared doubt'; const text=p.get('text')||p.get('url')||''
 const payload=useMemo(()=>({title,content:text,source_type:'share'}),[title,text])
 return <main style={{padding:24,maxWidth:700,margin:'0 auto'}}><h1>Doubt Snapshot</h1><p>{title}</p><pre style={{whiteSpace:'pre-wrap'}}>{text}</pre><p>Open Lyceum to send this snapshot to the AI teacher.</p><code>{JSON.stringify(payload)}</code></main>
}
