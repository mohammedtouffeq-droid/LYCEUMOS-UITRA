'use client';

import React, { useState } from 'react';
import { explanations, type TransferView, type classEvidence } from '../lib/transferReview';

const box: React.CSSProperties = {
  border: '1px solid var(--border)', padding: 16, borderRadius: 14, display: 'grid', gap: 12,
  background: 'var(--bg-elevated)', color: 'var(--text-primary)', minWidth: 0, overflowWrap: 'anywhere',
};
const field: React.CSSProperties = {
  border: '1px solid var(--border)', padding: 10, borderRadius: 8, minWidth: 0,
  width: '100%', color: 'var(--text-primary)', background: 'var(--bg-primary)', fontSize: 16,
};

export function TransferPractice({ view, send }: {
  view: TransferView;
  send: (data: Record<string, unknown>) => Promise<boolean>;
}) {
  const [saving,setSaving] = useState(false);
  const [error,setError] = useState('');
  const { last, next } = view;
  return <section style={box} data-testid="transfer-practice">
    <strong>Can you do it again?</strong>
    <small>Optional practice · {view.count} tried · Your first exit answer stays unchanged.</small>
    {last && <div role="status" data-testid="transfer-feedback">
      <strong>{last.result === 'correct' ? 'Correct on this item' : 'One thing to check'}</strong>
      <p>{explanations[last.result][0]}</p>
      <details><summary>Roman Hindi</summary><p>{explanations[last.result][1]}</p></details>
      <p>Your products were {last.first} and {last.second}. Your total was {last.sum} and size was {last.size}.</p>
      <code style={{whiteSpace:'normal'}}>{last.solution}</code>
    </div>}
    {next ? <form key={next.item} style={{display:'grid',gap:12}} onSubmit={async e=>{
      e.preventDefault();
      if (saving) return;
      const entries = Object.fromEntries(new FormData(e.currentTarget));
      setSaving(true);
      setError('');
      try {
        if (!await send({...entries,item:next.item})) setError('Check the four fields. Use whole numbers and rows × columns.');
      } catch {
        setError('Could not confirm your answer. Refresh the class before retrying.');
      } finally { setSaving(false); }
    }}>
      <span>Multiply this row by this column. Keep both signs.</span>
      <strong style={{fontSize:20}} data-testid="transfer-prompt">{next.prompt}</strong>
      <div style={{display:'grid',gap:10,gridTemplateColumns:'repeat(auto-fit,minmax(min(132px,100%),1fr))'}}>
        {['First product','Second product','Total','Output size'].map((label,i)=>
          <label key={label}>{label}
            <input style={field} name={['first','second','sum','size'][i]} maxLength={12}
              autoComplete="off" required placeholder={i===3?'rows × cols':'Signed integer'} />
          </label>)}
      </div>
      <button disabled={saving} type="submit" style={{...field,cursor:'pointer',fontWeight:700}}>
        {saving?'Checking…':'Check my work'}
      </button>
      {error && <span role="alert">{error}</span>}
    </form> : <p>You finished the practice set. Your delayed review is separate.</p>}
  </section>;
}

export function TransferReport({data:d}:{data:ReturnType<typeof classEvidence>}) {
  const pairs = d.held+d.improved+d.slipped+d.revisit;
  const needs = [
    [d.sign,'Predict the sign of each product before writing any numbers.'],
    [d.products,'Point to each row entry and its matching column entry. Multiply in order.'],
    [d.addition,'Put both signed products on a number line and add them.'],
    [d.shape,'Cover the inner dimensions. Read the two outside dimensions aloud.']
  ] as const;
  const [n,action]=[...needs].sort((a,b)=>b[0]-a[0])[0];
  return <section style={box} data-testid="transfer-report">
    <strong>What changed after practice?</strong>
    {d.tried===0 ? <span>No fresh problems attempted yet.</span> : <>
      <span>Correct on first try · {d.firstCorrect} of {d.tried} learners</span>
      <span>Correct on latest try · {d.latestCorrect} of {d.tried} learners</span>
      <span>First missed, latest correct · {d.recovered}</span>
      <small>Latest work needing attention · Signs {d.sign} · Products {d.products} · Addition {d.addition} · Shape {d.shape}</small>
      <strong>{n ? `Next warm-up for ${n} learner(s) — ${action}` : 'Collect a delayed check before moving on.'}</strong>
    </>}
    <strong>Exit and 48-hour check · {pairs} scored pairs</strong>
    <div style={{display:'grid',gap:8,gridTemplateColumns:'repeat(auto-fit,minmax(min(144px,100%),1fr))'}}>
      {[[d.held,'Both correct'],[d.improved,'Later correct only'],[d.slipped,'Exit correct only'],[d.revisit,'Both missed']].map(([value,label])=>
        <div key={label} style={{...box,padding:10,gap:2}}><b style={{fontSize:22}}>{value}</b>{label}</div>)}
    </div>
    <small>Scheduled {d.scheduled} · Due {d.due} · Awaiting review {d.pending}. Only completed, scored pairs are compared. Both tasks test signed products. Only the exit asks for dimensions.</small>
  </section>;
}

