import type {Story} from './lessons';

export default function Diagram({slug}: Pick<Story,'slug'>) {
  const mint = '#74f5d4', gold = '#ffce85', cloud = '#dedbff';
  const points = Array.from({length: 9}, (_,i) => i);
  return <svg aria-hidden="true" viewBox="0 0 340 170" width="100%" fill="none" strokeLinecap="round" strokeLinejoin="round">
    <defs>
      <pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="8" cy="8" r=".9" fill="#ffffff39"/></pattern>
      <radialGradient id="marble" cx=".3" cy=".25" r=".8"><stop stopColor="white"/><stop offset=".45" stopColor={mint}/><stop offset="1" stopColor="#2376a6"/></radialGradient>
    </defs>
    <rect width="340" height="170" fill="url(#dots)"/>
    <g strokeWidth="3" stroke={cloud} textAnchor="middle" fontFamily="system-ui,sans-serif">
    {slug === 'determinants' && <>
      <path d="M102 18H86V152H102M238 18H254V152H238"/>
      <path d="M132 48L208 122" stroke={mint}/><path d="M208 48L132 122" stroke={gold} strokeDasharray="6 6"/>
      {['a','b','c','d'].map((v,i)=><g transform={'translate('+(i%2?208:132)+' '+(i>1?122:48)+')'} key={v}>
        <circle r="23" stroke={i%3?gold:mint} fill="#181944"/><text y="8" fill="white" fontSize="26" stroke="none">{v}</text>
      </g>)}
    </>}
    {slug === 'motion' && <>
      <path d="M42 136H300M24 90H94M75 72L94 90L75 108" stroke={mint} />
      <rect x="108" y="60" width="120" height="54" rx="10" fill="#454295"/><circle cx="133" cy="124" r="12" fill="#101531"/><circle cx="204" cy="124" r="12" fill="#101531"/>
      <path d="M193 32H285L270 19M285 32L270 45" stroke={gold}/>
      <g fill="white" stroke="none" fontSize="20"><text x="168" y="94">m</text><text x="55" y="72">F</text><text x="171" y="38">a</text></g>
    </>}
    {slug === 'atoms' && <>
      {[0,50,-50].map(a=><g key={a} transform={'rotate('+a+' 170 85)'}><ellipse cx="170" cy="85" rx="98" ry="31" strokeWidth="1.3" stroke="#caccff"/><circle cx="268" cy="85" r="6" stroke="none" fill={mint}/></g>)}
      {[[157,73],[182,73],[155,98],[182,98],[170,85]].map(([x,y],i)=><circle key={i} cx={x} cy={y} r="13" fill={i%2?gold:'url(#marble)'} stroke="#151937"/>)}
    </>}
    {slug === 'dna' && points.map(i=>{
      const y=46*Math.sin((i+.5)*Math.PI/4);
      return <g key={i} transform={'translate('+(42+i*32)+' 85)'}><path d={'M0 '+y+'V'+-y} stroke="#bebbf8"/>
        {[1,-1].map(dir=><g key={dir}><circle cy={dir*y} r="13" fill={dir===1?mint:gold} stroke="none"/><text y={dir*y+5} stroke="none" fill="#14162c" fontWeight="700" fontSize="14">{(dir===1?'ACGTTGACC':'TGCAACTGG')[i]}</text></g>)}
      </g>
    })}
    {slug === 'trig' && <>
      <path d="M55 140H275V22Z" fill="#a990fc33" stroke={mint}/><path d="M55 140L275 22" stroke={cloud}/><path d="M275 22V140" stroke={gold}/><path d="M255 140V120H275M100 140Q100 128 94 119" strokeWidth="2"/>
      <g fontSize="19" stroke="none" fill="white"><text x="120" y="131">θ</text><text x="299" y="86">3</text><text x="173" y="163">4</text><text x="148" y="72">5</text></g>
    </>}
    {slug === 'energy' && <>
      <path d="M48 86H172M92 57H186M79 115H186" stroke={mint} strokeDasharray="19 8"/><circle cx="223" cy="86" r="53" fill="url(#marble)" stroke="none"/><path d="M195 86H251M234 69L251 86L234 103" stroke="#134961" strokeWidth="5"/>
    </>}
    {slug === 'solutions' && <>
      <path d="M115 21H225M125 21V70L81 134Q74 150 93 150H247Q266 150 259 134L215 70V21" fill="#a6cfff16"/>
      <path d="M116 96Q145 83 174 96T224 96L254 138Q257 144 246 144H94Q83 144 86 138Z" fill={mint} stroke="none"/>
      {points.map(i=><circle key={i} cx={130+i*10} cy={120-((i*37)%83)} r={3+i%4} fill={gold} stroke="#393273" strokeWidth="1.5"/>)}
    </>}
    {slug === 'algebra' && <>
      <path d="M55 41H285M170 41V138M130 138H210M98 41L54 102H142L98 41M242 41L198 102H286L242 41"/>
      <path d="M54 102Q98 151 142 102M198 102Q242 151 286 102" fill={mint} stroke={mint}/>
      <g fill={gold} stroke="none" fontSize="23"><text x="98" y="92">x</text><text x="242" y="92">?</text></g>
    </>}
    </g>
  </svg>
}
