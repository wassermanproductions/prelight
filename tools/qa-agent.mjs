// Agent and Resolve safety checks. node tools/qa-agent.mjs <scratchDir>
// Checks that need Resolve run only when a project with "Prelight" and "test" in its name is open.
import http from 'node:http';import {mkdirSync,existsSync,readdirSync} from 'node:fs';import path from 'node:path';import {spawn} from 'node:child_process';
process.env.PRELIGHT_DATA=path.join(process.argv[2],'qa-agent-data');mkdirSync(process.env.PRELIGHT_DATA,{recursive:true});
const {server}=await import('../server.mjs'),R=await import('../agent/resolve.mjs'),A=await import('../agent/run.mjs'),K=await import('../agent/tools.mjs');
await new Promise(r=>server.listen(0,'127.0.0.1',r));const port=server.address().port;let ok=0;const bad=[],t=(n,c,x='')=>{c?ok++:bad.push(n+'  '+JSON.stringify(x));};
const post=(p,b,h={'x-prelight':'1'})=>fetch(`http://127.0.0.1:${port}/api/${p}`,{method:'POST',headers:h,body:typeof b==='string'?b:JSON.stringify(b)}).then(async r=>({s:r.status,b:await r.json().catch(()=>({}))}));
const n=17,cube=g=>{const o=[];for(let b=0;b<n;b++)for(let y=0;y<n;y++)for(let r=0;r<n;r++)o.push(...[r,y,b].map((v,k)=>Math.min(1,(v/(n-1))*g[k])));return o;};
const L={name:'QA look',input:'srgb',inputName:'Rec.709',size:n,lut:cube([1,.8,.6]),neutral:cube([1,1,1]),tools:[],recipe:'# QA'};
// guards and bad input
for(const p of ['look','agent/start','agent/stop','agent/undo','resolve/open','models'])t('needs header '+p,(await post(p,{},{})).s===403);
t('evil origin',(await post('agent/start',{agent:'none'},{'x-prelight':'1',origin:'https://evil.example'})).s===403);
t('good look',(await post('look',L)).s===200);
for(const [k,x] of [['short lut',{lut:[1,2]}],['NaN in lut',{lut:L.lut.map((v,i)=>i===5?null:v)}],['size',{size:999}],['tool type',{tools:[{n:'A',t:'RunCommand',set:{},link:{},ex:{}}]}],['tool name',{tools:[{n:'a");x',t:'Blur',set:{},link:{},ex:{}}]}],['expression',{tools:[{n:'A',t:'Blur',set:{},link:{Input:'In'},ex:{XBlurSize:'os.execute("x")'}}]}]])t('rejects '+k,(await post('look',{...L,...x})).s===400);
t('unknown agent',(await post('agent/start',{agent:'bash'})).s===400);
for(const u of ['https://example.com/v1','http://8.8.8.8/v1','file:///etc/passwd','http://127.0.0.1.evil.com/v1','http://172.32.0.1/v1','x'])t('refuses model address '+u,(await post('models',{url:u})).s===400);
t('allows LAN',A.localUrl('http://192.168.1.9:1234/v1/')==='http://192.168.1.9:1234/v1');
t('claude has no other tools',(a=>a[a.indexOf('--tools')+1]===''&&a[a.indexOf('--allowedTools')+1]==='mcp__prelight'&&a.includes('--strict-mcp-config'))(A.claudeArgs('x')));
t('codex is read only',(a=>a[a.indexOf('-s')+1]==='read-only'&&a.includes('shell_tool')&&a.includes('--ignore-user-config'))(A.codexArgs('/x',{})));
// MCP handshake
await new Promise(done=>{const p=spawn(process.execPath,['agent/mcp.mjs'],{env:process.env});let o='';const k=setTimeout(()=>{t('mcp answers',false,o);p.kill();done();},8000);p.stdout.on('data',d=>{o+=d;if(o.includes('"id":3')){clearTimeout(k);const m=o.trim().split('\n').map(x=>JSON.parse(x));t('mcp lists 7 tools',m.find(x=>x.id===2)?.result?.tools?.length===7,m);t('mcp reads look',JSON.stringify(m.find(x=>x.id===3)).includes('QA look'));p.kill();done();}});
 p.stdin.write([{jsonrpc:'2.0',id:1,method:'initialize',params:{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'qa',version:'1'}}},{jsonrpc:'2.0',method:'notifications/initialized'},{jsonrpc:'2.0',id:2,method:'tools/list'},{jsonrpc:'2.0',id:3,method:'tools/call',params:{name:'get_look',arguments:{}}}].map(x=>JSON.stringify(x)+'\n').join(''));});
// stand-in local model
let mode='good',seen=[];const mock=http.createServer((q,s)=>{let b='';q.on('data',d=>b+=d);q.on('end',()=>{s.setHeader('content-type','application/json');if(q.url.endsWith('/models'))return s.end('{"data":[{"id":"stand-in"}]}');const d=JSON.parse(b);seen.push(d);const say=c=>s.end(JSON.stringify({choices:[{message:{role:'assistant',content:c}}]})),call=(n,a)=>s.end(JSON.stringify({choices:[{message:{role:'assistant',content:'',tool_calls:[{id:'c'+seen.length,type:'function',function:{name:n,arguments:JSON.stringify(a)}}]}}]}));const done=d.messages.filter(m=>m.role==='tool').length;
 if(mode==='chat')return say('Sure, I did it!');if(mode==='error'){s.statusCode=500;return s.end('{"error":{"message":"does not support tools"}}');}if(mode==='loop')return call('nope',{});if(mode==='hang')return;[()=>call('get_look',{}),()=>call('apply_look',{clips:'current',strength:50}),()=>call('check_clip',{})][done]?.()??(done>=3&&say('Done.'));});});await new Promise(r=>mock.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${mock.address().port}/v1`;
t('finds models',(await post('models',{url})).b.models?.[0]==='stand-in');
const run=async(o,stop)=>{seen=[];const r=await post('agent/start',{clips:'current',strength:100,lens:true,...o});if(r.s!==200)return r.b;if(stop){await new Promise(r=>setTimeout(r,300));t('second start refused',(await post('agent/start',{agent:'none'})).s===400);await post('agent/stop',{});}for(let i=0;i<300&&A.state().running;i++)await new Promise(r=>setTimeout(r,100));return A.state();};const txt=s=>s.events.map(e=>e.text).join(' | ');
mode='chat';let s=await run({agent:'local',url,model:'stand-in'});t('model that only talks is called out',/did not use the tools/.test(txt(s)),txt(s));
mode='error';s=await run({agent:'local',url,model:'stand-in'});t('model error shown',s.ok===false&&/does not support tools/.test(txt(s)),txt(s));
mode='loop';s=await run({agent:'local',url,model:'stand-in'});t('loop is stopped',/kept going/.test(txt(s))&&seen.length===16,seen.length);
mode='hang';s=await run({agent:'local',url,model:'stand-in'},true);t('stop works',s.running===false&&/Stopped/.test(txt(s)),txt(s));
// live
const st=await R.status();if(/prelight.*test/i.test(st.project||'')&&st.timeline){await R.undo({clips:'all'});const cur=async()=>(await R.list()).clips.map(c=>c.version);const before=await cur();
 mode='good';s=await run({agent:'local',url,model:'stand-in'});t('local model applies',s.ok===true&&(await cur()).filter(v=>v==='Prelight: QA look').length===1,txt(s));t('model never gets a picture',!JSON.stringify(seen).includes('image/')&&!/base64/.test(JSON.stringify(seen)));
 s=await run({agent:'none',clips:'all'});t('no agent, applied again',s.ok===true,txt(s));let u=await post('agent/undo',{clips:'all'});t('undo returns the earlier grade',JSON.stringify(await cur())===JSON.stringify(before),[u,await cur()]);
 u=await post('agent/undo',{clips:'all'});t('undo twice is harmless',u.s===200&&JSON.stringify(await cur())===JSON.stringify(before),u);
 console.log('live checks used',st.project,st.timeline);}else console.log('Resolve checks skipped:',st.project||'closed');
console.log(`${ok} agent checks passed, ${bad.length} problems`);if(bad.length)console.log(bad.join('\n').slice(0,3000));R.disconnect();process.exit(bad.length?1:0);
