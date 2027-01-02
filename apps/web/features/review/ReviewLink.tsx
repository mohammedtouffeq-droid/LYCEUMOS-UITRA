'use client';
import Link from 'next/link';
import {useChecks} from './Checks';
import {plan} from './model';
import css from './study.module.css';

export function ReviewLink(){
  const {events,status}=useChecks();
  const top=plan(events)[0];
  return <aside className={css.banner} aria-label="Personal review">
    <div><strong>{events.length?top.story.title:'Find your next practice question'}</strong>
      <p>{events.length?top.reason:'Eight topics. A new problem after each mistake.'}</p>
      {events.length>0&&<small>{events.length} checks · {status}</small>}</div>
    <Link href="/review">My review →</Link>
  </aside>;
}
