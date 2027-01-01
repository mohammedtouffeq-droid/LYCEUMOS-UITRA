import { stories } from '../lessons';

// A self-contained print view with no app shell, third-party requests or student data.
export const dynamic = 'force-dynamic';
const escapeText = (text: string) => text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
export function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const index = params.get('set') === 'B' ? 1 : 0;
  const set = index ? 'B' : 'A';
  const key = params.get('key') === '1';
  const title = key ? 'Teacher answer key' : 'Science & maths check';
  const content = stories.map(story=>{
    const [prompt, options, answer, working] = story.checks[index];
    const line = key
      ? '<b>'+'ABC'[answer]+' · '+escapeText(options[answer])+'</b> &nbsp; '+escapeText(working)
      : options.map((opt,i)=>'<span><b>'+'ABC'[i]+'</b> '+escapeText(opt)+'</span>').join('');
    return '<li><h2>'+escapeText(prompt)+'</h2><div>'+line+'</div></li>';
  }).join('');
  return new Response(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Lyceum · ${title} · Set ${set}</title>
<style>
*{box-sizing:border-box} body{color:#101830;background:#f3f4fb;font:16px/1.4 system-ui,sans-serif;margin:0}
nav,main{max-width:820px;margin:16px auto;padding:18px} nav{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
a,button{font:600 14px system-ui,sans-serif;border:1px solid #c8cce1;text-decoration:none;padding:12px;color:#212957;border-radius:10px;background:white;cursor:pointer}
button{background:#292667;color:white}main{background:white;border-radius:18px;padding:clamp(20px,5vw,48px)}
small{letter-spacing:.14em;font-weight:800;color:#3643ac}h1{margin:8px 0;font-size:1.85em;line-height:1.1}
ol{padding-left:24px}li{padding:11px 0;border-top:1px solid #cfd2de;break-inside:avoid}li::marker,b{font-weight:750;color:#3545a0}
h2{font-size:1em;margin:0 0 6px}span{display:inline-block;margin-right:2em}footer{color:#434e69;font-size:.9em}
@page{size:A4;margin:16mm}
@media print{nav{display:none}body{background:white;font:11pt/1.3 Arial,sans-serif}main{padding:0;margin:0}li{padding:3.5mm 0}h1{font-size:19pt}}
</style></head><body>
<nav><a href="/stories">← Stories</a><a href="?set=${index?'A':'B'}${key?'&amp;key=1':''}">Switch to set ${index?'A':'B'}</a>
<a href="?set=${set}${key?'':'&amp;key=1'}">${key?'Student sheet':'Teacher key'}</a><button onclick="window.print()">Print / Save PDF</button></nav>
<main><small>LYCEUM &nbsp; / &nbsp; STUDY STORIES &nbsp; / &nbsp; SET ${set}</small>
<h1>${title}</h1><p>${key?'One point per correct answer. Use the explanations to discuss mistakes.':'Circle one answer for each question. Show your working on separate paper.'}</p>
<ol>${content}</ol><footer>${key?'Compare the two sets by topic before planning the next lesson.':'Score &nbsp; ______ / '+stories.length} &nbsp; · &nbsp; Set ${set}</footer></main></body></html>`,
    {headers: {'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
}
