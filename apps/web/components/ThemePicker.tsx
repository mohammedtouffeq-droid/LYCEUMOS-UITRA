'use client';
import {useState} from 'react';
import {useTheme, THEMES} from '../lib/theme';
import CinematicScenePicker from './CinematicScenePicker';

export default function ThemePicker(){
 const [open,setOpen]=useState(false);
 const {theme, setTheme}=useTheme();

 function choose(id:string){
  setTheme(id as any);
  setOpen(false);
 }

 const current=THEMES.find(t=>t.id===theme)||THEMES[0];
 return <div className="theme-picker">
  <button className="btn btn-ghost theme-button" onClick={()=>setOpen(o=>!o)} aria-expanded={open} aria-haspopup="dialog">{current.name}</button>
  {open&&<div className="theme-panel" role="dialog" aria-label="Appearance settings">
   <div className="theme-panel-head"><div><b>Appearance</b><span>Choose a complete Lyceum visual world.</span></div><button className="icon-btn" onClick={()=>setOpen(false)} aria-label="Close">×</button></div>
   <div className="theme-grid">{THEMES.map(t=><button key={t.id} type="button" className={theme===t.id?'theme-card selected':'theme-card'} onClick={()=>choose(t.id)} aria-pressed={theme===t.id}>
    <span className={`theme-preview theme-${t.id}`}><span className="theme-preview-orb"/></span><strong>{t.name}</strong><small>{t.desc}</small>
   </button>)}</div>
   <div className="cinematic-picker-head"><b>Real-space cinematic scenes</b><span>20 NASA-sourced visual worlds. Choose one or let Lyceum rotate them automatically.</span></div><CinematicScenePicker/><p className="theme-panel-note">Palette and cinematic scene selection are saved locally on this browser.</p>
  </div>}
 </div>;
}

