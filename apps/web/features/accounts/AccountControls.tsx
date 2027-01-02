'use client';

import Link from 'next/link';
import {useState,type FormEvent} from 'react';
import {access,forgetPosition,notifySession,resumePosition} from './access';
import {useSession} from './Session';
import ui from './Account.module.css';

export function AccountControls(){
  const {user,checking,unavailable}=useSession();
  const [busy,wait]=useState(false);
  const [message,say]=useState('');
  const [dismissed,hide]=useState(false);
  const resume=user&&!dismissed?resumePosition(user.username):null;
  async function logout(){
    wait(true);say('');
    try{
      await access('logout',{});
      notifySession();
      location.replace('/login');
    }catch{
      notifySession();
      say('Could not confirm sign out. Reconnect before leaving this device.');
      wait(false);
    }
  }
  async function change(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    const form=e.currentTarget;
    const data=new FormData(form);
    const current_password=String(data.get('current')||''),new_password=String(data.get('new')||'');
    if(new_password!==data.get('repeat'))return say('Passwords do not match.');
    if(new_password===current_password||new_password.trim().length<8)return say('Choose a different password with at least 8 characters.');
    wait(true);say('');
    try{
      await access('change-password',{current_password,new_password});
      form.reset();say('Password changed. Use your new password the next time you sign in.');
    }catch(err){say(err instanceof Error?err.message:'Could not change password.')}
    finally{wait(false)}
  }
  return <section className={ui.panel} aria-label="Lyceum account">
    <div className={ui.line}>
      <h2>{user?user.name:'Lyceum account'}</h2>
      {user?<button disabled={busy} onClick={logout}>Sign out of Lyceum</button>:
        !checking&&<Link href="/login">Sign in to Lyceum</Link>}
    </div>
    {user?<div className={ui.controls}>
      <p>@{user.username} · {user.role} · Verified session</p>
      <p>On this browser, Lyceum remembers the last study page for this account. Study Stories and review checks have optional account sync. Other lesson progress and the timetable are still device-local and may be visible to others on this browser.</p>
      <div className={ui.line}>
        {resume&&<><Link href={resume}>Resume last page · {resume.slice(1).replace(/[-/]/g,' ')}</Link>
          <button onClick={()=>{forgetPosition(user.username);hide(true)}}>Forget last page</button></>}
        <Link href="/review">Review &amp; sync</Link><Link href="/connections">Study connections</Link><Link href="/school">School workspace</Link>
      </div>
      <details><summary>Change password</summary>
        <form className={ui.form} onSubmit={change}>
          <label>Current password<input name="current" type="password" autoComplete="current-password" required maxLength={128}/></label>
          <label>New password<input name="new" type="password" autoComplete="new-password" required minLength={8} maxLength={128}/></label>
          <label>Repeat new password<input name="repeat" type="password" autoComplete="new-password" required minLength={8} maxLength={128}/></label>
          <button disabled={busy} className={ui.primary}>Update password</button>
        </form>
      </details>
    </div>:<p>{checking?'Checking your session…':unavailable?'Unable to confirm your session. Reconnect and refresh.':'Your local profile and Study Rooms login are separate from your Lyceum account.'}</p>}
    {message&&<p className={ui.notice} role="status">{message}</p>}
  </section>;
}
