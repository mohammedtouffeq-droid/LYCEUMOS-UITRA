'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { getCurriculumPack, getExample, listCurriculumPacks } from '../lib/curriculumEngine';
import { addFlashcardToDeck } from '../lib/masteryStore';

const packs = listCurriculumPacks();
const slug = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export default function PackExplorer() {
  const [filter,filterBy]=useState('');
  const countries=new Intl.DisplayNames(['en'],{type:'region'});
  const matches=packs.filter(p=> [p.name,p.country,p.country==='INT'?'International':countries.of(p.country),p.region,p.level]
    .join(' ').toLowerCase().includes(filter.trim().toLowerCase()));
  const [packId, setPackId] = useState('in-telangana-ssc-10');
  const [topicId, setTopicId] = useState('ratios');
  const [picked, setPicked] = useState<number | null>(null);
  const [saved, setSaved] = useState(false);
  const [remember, setRemember] = useState(false);
  const [progress, setProgress] = useState<Record<string, boolean>>({});
  const storageKey = 'lyceum_local_learning_v1';
  const pack = getCurriculumPack(packId)!;
  const topics = pack.subjects.flatMap(subject => subject.units.flatMap(unit =>
    unit.topics.map(topic => ({
      id: slug(topic), subject: subject.name, unit: unit.name, topic, lesson: getExample(pack.id, slug(topic)),
    }))));
  const current = topics.find(t => t.id === topicId) || topics.find(t => t.lesson) || topics[0];
  const lesson = current.lesson;
  function select(id: string) {
    setPicked(null);
    setSaved(false);
    setTopicId(id);
  }
  useEffect(() => {
    if(location.hash==='#topics')requestAnimationFrame(()=>document.getElementById('topics')?.scrollIntoView({block:'start'}));
    const p = new URLSearchParams(window.location.search);
    let stored: { pack?: string; topic?: string; progress?: Record<string, boolean> } | null = null;
    try { stored = JSON.parse(localStorage.getItem(storageKey) || 'null'); } catch {}
    if (stored?.pack) { setRemember(true); setProgress(stored.progress || {}); }
    const id = p.get('pack') || stored?.pack;
    if (id && packs.some(pack => pack.id === id)) {
      setPackId(id);
      select(p.get('topic') || (id === stored?.pack ? stored?.topic : '') || '');
    }
  }, []);

  useEffect(() => {
    if (!remember) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify({ pack: packId, topic: current.id, progress }));
    } catch { setRemember(false); }
  }, [remember, packId, current.id, progress]);
  const retry = topics.find(t => progress[packId + ':' + t.id] === false);
  const completed = topics.filter(t => progress[packId + ':' + t.id] === true).length;

  return (
    <section id="topics" className="card" style={{ scrollMarginTop: 100, padding: 18, display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 12 }}>
      <h2 className="ly-serif" style={{ margin: 0 }}>Study by syllabus</h2>
      <small>Selected topics only · {packs.length} packs. Search by country, state, board or grade.</small>
      <input className="input" type="search" aria-label="Find a syllabus" style={{width:'100%',minWidth:0}} value={filter} onChange={e=>filterBy(e.target.value)} placeholder="Try Telangana or Singapore" />
      {filter.trim()&&<div style={{display:'flex',flexWrap:'wrap',gap:8}}>
        {!matches.length && <small>No matching pack yet. Try a country or board.</small>}
        {matches.map(p=><button className="btn btn-ghost" key={p.id} style={{whiteSpace:'normal',maxWidth:'100%'}} onClick={()=>{setPackId(p.id);select('');filterBy('')}}>{p.name}</button>)}
      </div>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: 10 }}>
        <select className="select" aria-label="Curriculum pack" value={pack.id} style={{ width: '100%', minWidth: 0 }}
          onChange={e => { setPackId(e.target.value); select(''); }}>
          {packs.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select className="select" aria-label="Syllabus topic" value={current.id} style={{ width: '100%', minWidth: 0 }} onChange={e => select(e.target.value)}>
          {topics.map(t => <option key={t.id} value={t.id}>{t.subject} · {t.unit} · {t.topic}{t.lesson ? ' ✓' : ''}</option>)}
        </select>
      </div>
      <small>{topics.filter(t => t.lesson).length} of {topics.length} topics have a worked example (✓). <a href={pack.source} rel="noreferrer" target="_blank">Board or publisher site</a></small>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        {pack.id.startsWith('in-cbse-') && <a href="https://ncert.nic.in/textbook.php" target="_blank" rel="noreferrer">NCERT textbooks</a>}
        {['in-cbse-9', 'in-cbse-10', 'in-cbse-11', 'in-cbse-12'].includes(pack.id) &&
          <a href="https://cbseacademic.nic.in/curriculum_2027.html" target="_blank" rel="noreferrer">CBSE 2026–27 curriculum</a>}
        {pack.id === 'in-icse-10' && <a href="https://cisce.org/icse-regulations-and-syllabuses-2027/" target="_blank" rel="noreferrer">ICSE 2027 syllabus</a>}
        {pack.id === 'in-telangana-ssc-10' && <a href="https://scert.telangana.gov.in/" target="_blank" rel="noreferrer">SCERT Telangana</a>}
        <label><input type="checkbox" checked={remember} onChange={e => {
          setRemember(e.target.checked);
          if (!e.target.checked) {
            setProgress({});
            try { localStorage.removeItem(storageKey); } catch {}
          }
        }} /> Remember my syllabus and quiz results on this browser</label>
        {remember && <small>{completed} {completed === 1 ? 'topic' : 'topics'} answered correctly in this pack</small>}
        {remember && retry && <button type="button" className="btn btn-ghost" onClick={() => select(retry.id)}>Review {retry.topic}</button>}
      </div>
      {lesson ? (
        <>
          <strong>{lesson.title}</strong>
          <div style={{ lineHeight: 1.65 }}>{lesson.concept}</div>
          <details>
            <summary style={{ cursor: 'pointer' }}>Worked example</summary>
            <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', lineHeight: 1.6 }}>{lesson.solved_example}</p>
          </details>
          <strong>{lesson.check_in.question}</strong>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {lesson.check_in.choices.map((choice, i) => (
              <button key={i} disabled={picked !== null} className={picked === i ? 'btn btn-primary' : 'btn btn-ghost'}
                style={{ whiteSpace: 'normal', maxWidth: '100%', overflowWrap: 'anywhere' }}
                onClick={() => {
                  setPicked(i);
                  if (remember) {
                    const correct = i === lesson.check_in.correct_index;
                    setProgress(prev => ({ ...prev, [packId + ':' + current.id]: correct }));
                  }
                }}>{choice}</button>
            ))}
          </div>
          {picked !== null && <div role="status">
            <p>{picked === lesson.check_in.correct_index ? 'Correct.' : 'Review this one.'} {lesson.check_in.explanation}</p>
            <button className="btn btn-ghost" onClick={() => select(current.id)}>Try again</button>
            <button className="btn btn-ghost" disabled={saved} onClick={() => setSaved(addFlashcardToDeck(
              pack.name + ' · ' + current.subject, lesson.check_in.question,
              lesson.check_in.choices[lesson.check_in.correct_index] + '\n' + lesson.check_in.explanation
            ))}>{saved ? 'Saved to flashcards' : 'Save for revision'}</button>
          </div>}
        </>
      ) : <p>Only the syllabus outline is available for this topic. A worked example is still needed.</p>}
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <Link className="btn btn-primary" href={'/study-rooms?goal=' + encodeURIComponent('Practise ' + current.unit + ' · ' + current.topic)}>Study together</Link>
        <Link className="btn btn-ghost" href={'/settings/timetable?'+new URLSearchParams({task:current.topic.slice(0,64),pack:pack.id,topic:current.id})}>Schedule this topic</Link>
        {lesson && <Link className="btn btn-ghost" href={'/tutor?pack=' + encodeURIComponent(pack.id) + '&topic=' + current.id}>Ask about this lesson</Link>}
      </div>
    </section>
  );
}
