'use client';
import { useEffect } from 'react';
export default function Error({error, reset}:{error:Error&{digest?:string};reset:()=>void}){
  useEffect(() => {
    console.error('Lyceum Client Error Boundary caught:', error);
  }, [error]);
  return <main className="page-pad"><section className="card state state-error"><div><span className="badge">RECOVERABLE ERROR</span><h2>That page could not load.</h2><p>{error?.message || 'Try again. If the problem continues, reconnect and reload.'}</p></div><button className="btn btn-brand" onClick={reset}>Try again</button></section></main>;
}
