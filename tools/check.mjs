// Runs every suite, a few at a time: node tools/check.mjs   One part: node tools/check.mjs ui    Resolve's own checks run only with a test project open.
import {spawn} from 'node:child_process';import {mkdtempSync,rmSync} from 'node:fs';import os from 'node:os';import path from 'node:path';
process.env.PRELIGHT_OFFLINE='1';const dir=mkdtempSync(path.join(os.tmpdir(),'prelight-check-'));
const jobs=[['qa-api'],['qa-agent',dir],['qa-steps',dir],...['look','gear','ui','export'].map(p=>['qa-browser',dir,p])];let failed=0;
const part=process.argv[2];if(part)jobs.splice(0,jobs.length,...jobs.filter(j=>part==='core'?j[0]!=='qa-browser':j[2]===part));if(!jobs.length){console.log('No such part');process.exit(1);}
const run=([f,...a])=>new Promise(done=>{const p=spawn(process.execPath,[`tools/${f}.mjs`,...a]);let o='';for(const s of [p.stdout,p.stderr])s.on('data',d=>o+=d);const k=setTimeout(()=>p.kill(),process.env.CI?900000:240000);p.on('close',c=>{clearTimeout(k);const n=[f,a[1]].filter(Boolean).join(' ');if(c){failed++;console.log(`FAILED ${n}\n${o.slice(-3500)}`);}else console.log(`ok ${n}: ${(o.match(/^.*(passed|problems).*$/m)||[''])[0]}`);done();});});
const wide=process.env.CI?1:3;await Promise.all(Array.from({length:wide},async()=>{while(jobs.length)await run(jobs.shift());}));rmSync(dir,{recursive:true,force:true,maxRetries:5});process.exit(failed?1:0);
