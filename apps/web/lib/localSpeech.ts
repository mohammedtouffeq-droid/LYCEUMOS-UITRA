export type LocalSpeechResult={supported:boolean;local:boolean;message:string}
export async function localSpeechAvailability(lang='en-US'):Promise<LocalSpeechResult>{
 const C=(globalThis as any).SpeechRecognition||(globalThis as any).webkitSpeechRecognition
 if(!C)return {supported:false,local:false,message:'SpeechRecognition is unavailable.'}
 try{
  const a=typeof C.available==='function'?await C.available({langs:[lang],processLocally:true}):'unknown'
  return {supported:true,local:a==='available'||a==='unknown',message:a==='available'?'On-device speech pack available.':'Browser speech recognition available; local mode may depend on installed language pack.'}
 }catch{return {supported:true,local:false,message:'On-device speech language pack is unavailable.'}}
}
export function createLocalRecognition(lang='en-US',onText:(text:string)=>void,onEnd:()=>void){
 const C=(globalThis as any).SpeechRecognition||(globalThis as any).webkitSpeechRecognition; if(!C)throw new Error('SpeechRecognition unavailable.')
 const r=new C();r.lang=lang;r.continuous=true;r.interimResults=true;r.maxAlternatives=1
 if('processLocally' in r)r.processLocally=true
 r.onresult=(e:any)=>{let text='';for(let i=e.resultIndex;i<e.results.length;i++)text+=e.results[i][0].transcript;onText(text)};r.onend=onEnd;r.start();return r
}
