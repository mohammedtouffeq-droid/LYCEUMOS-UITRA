'use client';

import Link from 'next/link';
import {useEffect,useRef,useState,type FormEvent} from 'react';
import {loginScholar,registerScholar} from '../../lib/supabaseStudyRooms';
import {buildGoogleOAuthUrl,requestSixDigitEmailOtp,verifySixDigitEmailOtp} from '../../lib/supabaseMultiplayer';
import {access,destination,notifySession,resumePosition,type Identity} from '../../features/accounts/access';
import ui from '../../features/accounts/Account.module.css';

type Mode='login'|'signup'|'recover';
export default function LoginPage(){
  const [mode,choose]=useState<Mode>('login');
  const [rooms,setRooms]=useState(false);
  const [busy,wait]=useState(false);
  const [message,say]=useState('');
  const [inbox,setInbox]=useState('');
  const [code,setCode]=useState('');
  const [show,toggle]=useState(false);
  const callbackStarted=useRef(false);
  const next=useRef<string|null>(null);

  useEffect(()=>{
    const url=new URL(location.href);
    if(callbackStarted.current)return;
    next.current=destination(url.searchParams.get('next'));
    setRooms(next.current==='/study-rooms'||url.searchParams.get('account')==='rooms');
    if(url.searchParams.get('mode')==='signup')choose('signup');
    if(!url.searchParams.has('code')&&!url.searchParams.has('error'))return;
    callbackStarted.current=true;
    history.replaceState(null,'','/login');
    void run(async()=>{
      const expected=sessionStorage.getItem('lyceum_google_state');
      sessionStorage.removeItem('lyceum_google_state');
      next.current=destination(sessionStorage.getItem('lyceum_google_next'));
      sessionStorage.removeItem('lyceum_google_next');
      if(!expected||expected!==url.searchParams.get('state')||!url.searchParams.get('code'))
        throw new Error('Google sign-in was cancelled or expired. Please start again.');
      const res=await fetch('/api/auth/google',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({code:url.searchParams.get('code')}),signal:AbortSignal.timeout(20000)});
      const data=await res.json();
      if(!res.ok || !data.smtpSent || data.step!=='otp_required'||!data.email)
        throw new Error('Google verification could not be completed. Use your password or request a code.');
      setInbox(data.email);
      say('Check your email for the six-digit code.');
    });
  },[]);

  async function run(fn:()=>Promise<void>){
    wait(true);say('');
    try{await fn()}catch(err){
      say(err instanceof Error&&err.name==='Error'?err.message:'Connection interrupted. Check your network and retry.');
    }finally{wait(false)}
  }
  function switchMode(value:Mode){
    choose(value);toggle(false);say('');setCode('');setInbox('');
  }
  async function finish(){
    notifySession();
    const user=await access<Identity>('session');
    if(!user.username)throw new Error('Could not confirm your session. Please try again.');
    const target=next.current||resumePosition(user.username)||'/account';
    location.replace(target);
  }
  function passwordForm(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    const form=new FormData(e.currentTarget);
    const value=(key:string)=>String(form.get(key)||'');
    const user_id=value('identifier').trim().replace(/^@/,'');
    const password=value('password');
    void run(async()=>{
      if(!user_id)throw new Error('Enter a username or email address.');
      if(mode==='recover'){
        await access('recover',{user_id});
        say('Request received. Automatic email resets are unavailable. Contact your school administrator for help.');return;
      }
      const email=value('email').trim(),name=value('name').trim();
      if(mode==='signup'){
        if(!name||!/^[a-zA-Z0-9_.-]{3,50}$/.test(user_id))
          throw new Error('Enter your name and a username with 3–50 letters, digits, dots, hyphens or underscores.');
        if(password.trim().length<8)throw new Error('Use at least 8 characters for your password.');
        if(password!==value('confirm'))throw new Error('Passwords do not match.');
      }
      if(rooms){
        try{
          if(mode==='signup')await registerScholar({username:user_id,password,email,displayName:name,accountRole:'student',isMinor:form.has('minor')});
          else await loginScholar(user_id,password);
        }catch{throw new Error('Study Rooms could not verify your account. Check the details or try again later.')}
        location.replace(next.current==='/study-rooms'?next.current:'/account?account=rooms');
        return;
      }
      await access(mode,{user_id,password,email,name});
      await finish();
    });
  }
  function emailForm(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    const address=String(new FormData(e.currentTarget).get('email')||'').trim();
    void run(async()=>{
      if(!inbox){
        const reply=await requestSixDigitEmailOtp(address);
        setInbox(address);say(reply.message);return;
      }
      const result=await verifySixDigitEmailOtp(inbox,code);
      if(result.workspace)await finish();
      else location.replace(next.current==='/study-rooms'?next.current:'/account?account=rooms');
    });
  }
  const signup=mode==='signup',recover=mode==='recover';
  return <div className={ui.wrap}>
    <div className={ui.intro}>
      <Link href="/">← Lyceum</Link>
      <h1>Back to your<br/>study space.</h1>
      <p>Choose your account to continue. Your timetable, notes and practice on this browser stay on this device.</p>
      <div className={ui.art} aria-hidden="true"/>
    </div>
    <section className={ui.panel} aria-label="Account access" aria-busy={busy}>
      <h2>{recover?'Account recovery':signup?'Create an account':'Welcome back'}</h2>
      <div className={ui.tabs}>
        {['Lyceum','Study Rooms'].map((name,i)=><button key={name} type="button" disabled={busy}
          aria-pressed={rooms===Boolean(i)} onClick={()=>{setRooms(Boolean(i));switchMode('login')}}>{name}</button>)}
      </div>
      <p>{rooms?'Use your existing Scholar profile for groups and messaging.':recover?'Submit a request for manual support. No email will be sent automatically.':'Use your Lyceum or school ID. Class access requires enrollment.'}</p>
      {message&&<div className={ui.notice} role="status" data-testid="auth-status-msg">{message}</div>}
      {!inbox&&<>
        <form className={ui.form} key={mode+String(rooms)} onSubmit={passwordForm}>
          {signup&&<>
            <label>Display name<input required name="name" autoComplete="name" maxLength={100}/></label>
            <label>Email (optional)<input type="email" name="email" autoComplete="email" maxLength={254}/></label>
          </>}
          <label>{signup?'Username':'Username or email'}<input data-testid="login-username-input" name="identifier" autoComplete="username" autoCapitalize="none" spellCheck={false} required maxLength={signup?50:150}/></label>
          {!recover&&<>
            <label>Password<input data-testid="login-password-input" type={show?'text':'password'} name="password"
              autoComplete={signup?'new-password':'current-password'} minLength={signup?8:1} maxLength={128} required/></label>
            {signup&&<label>Confirm password<input type={show?'text':'password'} name="confirm" autoComplete="new-password" minLength={8} maxLength={128} required/></label>}
            {signup&&rooms&&<label className={ui.inline}><input type="checkbox" name="minor" defaultChecked/>I am under 18</label>}
            <div className={ui.line}>
              <label className={ui.inline}><input type="checkbox" checked={show} onChange={()=>toggle(!show)}/>Show password</label>
              {!rooms&&!signup&&<button type="button" disabled={busy} className={ui.subtle} onClick={()=>switchMode('recover')}>Forgot password?</button>}
            </div>
          </>}
          <button className={ui.primary} data-testid="auth-submit-btn" disabled={busy}>{busy?'Please wait…':recover?'Request help':signup?'Create account':'Sign in'}</button>
        </form>
        <button className={ui.subtle} disabled={busy} onClick={()=>switchMode(mode==='login'?'signup':'login')}>{mode==='login'?'Create a new account':'Back to sign in'}</button>
      </>}
      {!recover&&!signup&&<div className={ui.providers}>
        <small>Other sign-in options depend on your configured email provider. Your school and Study Rooms profiles remain separate.</small>
        <form className={ui.form} onSubmit={emailForm}>
          {inbox?<><label>Code sent to {inbox}<input data-testid="otp-code-input" inputMode="numeric" autoComplete="one-time-code" required pattern="[0-9]{6}" maxLength={6} value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,''))}/></label>
            <button data-testid="verify-otp-btn" className={ui.primary} disabled={busy||code.length!==6}>Verify code</button>
            <button type="button" disabled={busy} onClick={()=>switchMode('login')}>Use another email</button></>:
            <><label>Email for a one-time code<input data-testid="otp-email-input" type="email" autoComplete="email" name="email" maxLength={254} required/></label>
            <button data-testid="send-otp-btn" disabled={busy}>Send email code</button></>}
        </form>
        {!inbox&&<button data-testid="google-oauth-signin-btn" disabled={busy} onClick={()=>{
          try{sessionStorage.setItem('lyceum_google_next',next.current||'');location.assign(buildGoogleOAuthUrl())}
          catch{say('Enable browser storage for Google sign-in or use a password.')}
        }}>Continue with Google</button>}
      </div>}
      <div className={ui.line}><Link href="/learn">Study as guest</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></div>
    </section>
  </div>
}
