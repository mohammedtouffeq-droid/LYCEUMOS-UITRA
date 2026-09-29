#!/usr/bin/env node
/** Direct Node -> ffmpeg HLS pipeline. Usage: node scripts/hls_pipeline.mjs input.mp4 outdir */
import {spawnSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';

const [input, outdir] = process.argv.slice(2);
if (!input || !outdir) { console.error('Usage: node scripts/hls_pipeline.mjs <input> <output-dir>'); process.exit(2); }
const ffmpeg = process.env.FFMPEG_BIN || 'ffmpeg';
const profiles = [['360p',640,360,'700k','96k'],['720p',1280,720,'2500k','128k'],['1080p',1920,1080,'5000k','160k']];
mkdirSync(outdir, {recursive:true});
for (const [name,w,h,v,a] of profiles) {
  const dir=join(outdir,name); mkdirSync(dir,{recursive:true});
  const args=['-y','-i',input,'-map','0:v:0','-map','0:a:0?','-vf',`scale=w=${w}:h=${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2`,'-c:v','libx264','-preset',process.env.HLS_PRESET||'veryfast','-b:v',v,'-maxrate',v,'-bufsize','2M','-g','48','-keyint_min','48','-sc_threshold','0','-c:a','aac','-b:a',a,'-ac','2','-f','hls','-hls_time','6','-hls_playlist_type','vod','-hls_flags','independent_segments','-hls_segment_filename',join(dir,'segment_%05d.ts'),join(dir,'index.m3u8')];
  const r=spawnSync(ffmpeg,args,{stdio:'inherit'});
  if(r.error || r.status!==0){process.exit(r.status||1);}
}
console.log(JSON.stringify({status:'completed', output:outdir, profiles:profiles.map(p=>p[0])}));
