// Talks to DaVinci Resolve through the connector that ships inside Resolve 21.2 and later.
import {spawn} from 'node:child_process';import {readFile,writeFile,mkdir,mkdtemp,rm,access} from 'node:fs/promises';import path from 'node:path';import os from 'node:os';import {fileURLToPath} from 'node:url';
export const HOME=path.join(path.dirname(fileURLToPath(import.meta.url)),'..');
export const DATA=process.env.PRELIGHT_DATA||path.join(HOME,'data');
const BIN=process.env.PRELIGHT_RESOLVE_MCP||'/Applications/DaVinci Resolve/DaVinci Resolve.app/Contents/Applications/ResolveMCP';
const LUTS=process.env.PRELIGHT_LUT_DIR||'/Library/Application Support/Blackmagic Design/DaVinci Resolve/LUT';
export const connector=()=>access(BIN).then(()=>true,()=>false);
let conn=null;
function connect(){if(conn)return conn;const p=spawn(BIN,[],{stdio:['pipe','pipe','ignore']}),wait=new Map();let buf='',id=0;
  const fail=e=>{for(const w of wait.values())w.j(e);wait.clear();if(conn===me)conn=null;};const me={p,call(method,params,ms=70000){return new Promise((r,j)=>{const n=++id,k=setTimeout(()=>{wait.delete(n);j(Error('Resolve did not answer in time.'));},ms);wait.set(n,{r:v=>{clearTimeout(k);r(v);},j:e=>{clearTimeout(k);j(e);}});p.stdin.write(JSON.stringify({jsonrpc:'2.0',id:n,method,params})+'\n');});}};
  p.on('error',()=>fail(Error('DaVinci Resolve’s agent connector was not found. It comes with Resolve 21.2 or later.')));p.on('exit',()=>fail(Error('The connection to Resolve closed.')));p.stdin.on('error',()=>{});
  p.stdout.on('data',d=>{buf+=d;let i;while((i=buf.indexOf('\n'))>=0){const l=buf.slice(0,i);buf=buf.slice(i+1);let m;try{m=JSON.parse(l);}catch{continue;}const w=wait.get(m.id);if(!w)continue;wait.delete(m.id);m.error?w.j(Error(m.error.message)):w.r(m.result);}});
  me.ready=me.call('initialize',{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'prelight',version:'1'}},20000).then(()=>p.stdin.write('{"jsonrpc":"2.0","method":"notifications/initialized"}\n'));return conn=me;}
export function disconnect(){conn?.p.kill();conn=null;}
async function tool(name,args={}){const c=connect();await c.ready;const r=await c.call('tools/call',{name,arguments:args});if(r.isError)throw Error((r.content||[]).map(x=>x.text||'').join(' ').slice(0,600)||'Resolve reported an error.');return r.content||[];}
const text=c=>c.filter(x=>x.type==='text').map(x=>x.text).join('\n');
const running=async()=>{const t=text(await tool('get_resolve_status'));try{return JSON.parse(t);}catch{return {running:/running"?:\s*true/.test(t)};}};
// Arguments travel as one JSON string literal, never as code.
const PRE=`import json
A=json.loads(__ARGS__)
p=project
tl=p.GetCurrentTimeline() if p else None
def clips():
    o=[]
    for t in range(1,(tl.GetTrackCount('video') or 0)+1):
        for i,c in enumerate(tl.GetItemListInTrack('video',t) or []): o.append((t,i+1,c))
    return o
def pick(w):
    a=clips()
    if w=='all': return a
    if w=='current':
        c=tl.GetCurrentVideoItem(); u=c.GetUniqueId() if c else None
        return [x for x in a if x[2].GetUniqueId()==u]
    if w=='selected':
        s=set(c.GetUniqueId() for c in (tl.GetSelectedClips() or []))
        return [x for x in a if x[2].GetUniqueId() in s]
    return [x for x in a if x[2].GetUniqueId() in w]
LENS='Prelight lens'
# False when the person has rebuilt our composition, which makes it theirs
def usable(c):
    x=c.GetFusionCompByName(LENS)
    return bool(x and x.FindTool('MediaIn1') and x.FindTool('MediaOut1'))
# Resolve will not delete a clip's only Fusion composition, so ours is emptied to a plain pass-through instead.
def clear(c):
    if not usable(c): return None
    x=c.GetFusionCompByName(LENS); i=x.FindTool('MediaIn1'); o=x.FindTool('MediaOut1'); o.ConnectInput('Input',i)
    for z in list(x.GetToolList(False).values()):
        if z.GetAttrs()['TOOLS_Name'] not in ('MediaIn1','MediaOut1'): z.Delete()
    return x
def cur(c): return (c.GetCurrentVersion() or {}).get('versionName','')
`;
async function py(code,args={}){if(!(await running()).running)throw Error('DaVinci Resolve is not open. Open it with your project and timeline, then try again.');const t=text(await tool('run_script',{script:PRE.replace('__ARGS__',()=>JSON.stringify(JSON.stringify(args)))+code,timeout:60}));let r;try{r=JSON.parse(t);}catch{throw Error(t.slice(0,500));}if(r.error)throw Error(String(r.error).slice(-500));return r.result;}
const NOTL=`result={'error':'Open a project and a timeline in Resolve first.'}
if tl:
`;
const ind=s=>s.split('\n').map(l=>l?'    '+l:l).join('\n');
const run=async(code,args)=>{const r=await py(NOTL+ind(code),args);if(r?.error)throw Error(r.error);return r;};
export async function status(){if(!await connector())return {connector:false,running:false};const s=await running();if(!s.running)return {connector:true,running:false,version:s.version};
  const r=await py(`result={'project':p.GetName() if p else '','timeline':tl.GetName() if tl else '','clips':len(clips()) if tl else 0,'colour':p.GetSetting('colorScienceMode') if p else ''}`);return {connector:true,running:true,version:s.version,...r,managed:!!r.colour&&r.colour!=='davinciYRGB'};}
export const open=async()=>{await tool('launch_resolve');return status();};
export const list=()=>run(`me=tl.GetCurrentVideoItem(); mid=me.GetUniqueId() if me else None
sel=set(c.GetUniqueId() for c in (tl.GetSelectedClips() or []))
o=[]
for t,i,c in clips()[:300]:
    u=c.GetUniqueId(); g=c.GetNodeGraph(); n=g.GetNumNodes() if g else 0
    o.append({'id':u,'track':t,'number':i,'name':c.GetName(),'under_playhead':u==mid,'selected':u in sel,'version':cur(c),'nodes':n,'last_node':g.GetToolsInNode(n) if n else [],'can_grade':bool(c.GetMediaPoolItem()) and n>0})
result={'project':p.GetName(),'timeline':tl.GetName(),'colour':p.GetSetting('colorScienceMode'),'clips':o}`);

const slug=s=>(String(s).normalize('NFKD').replace(/[^\w -]+/g,'').trim().replace(/\s+/g,'-').slice(0,40)||'look').toLowerCase();
const J=f=>path.join(DATA,f);
export async function saveLook(b){const n=b.size|0;if(n<2||n>65||!Array.isArray(b.lut)||b.lut.length!==n**3*3||!b.lut.every(Number.isFinite)||!Array.isArray(b.neutral)||b.neutral.length!==b.lut.length||!b.neutral.every(Number.isFinite))throw Error('The look is incomplete. Send it again from Prelight.');
  const okv=v=>typeof v==='number'&&Number.isFinite(v)||typeof v==='string'&&v.length<120;const tools=(Array.isArray(b.tools)?b.tools:[]).slice(0,60).map(t=>{if(!/^\w{1,40}$/.test(t.n)||!TOOLS.has(t.t))throw Error('Unknown effect in the look.');const c=o=>Object.fromEntries(Object.entries(o||{}).filter(([k,v])=>/^\w{1,40}$/.test(k)&&okv(v)));if(Object.values(t.ex||{}).some(x=>!/^(self\.Input\.(Width|Height)\*\d*\.?\d+|min\(self\.Input\.Width,\d{2,4}\)|self\.Input\.Height\*min\(1,\d{2,4}\/self\.Input\.Width\)|Float\.Output\.(Width|Height))$/.test(x)))throw Error('Unknown effect formula in the look.');return {n:t.n,t:t.t,set:c(t.set),ex:c(t.ex),link:c(t.link)};});
  const look={name:String(b.name||'Look').replace(/[^\p{L}\p{N} ._()-]/gu,'').slice(0,60)||'Look',input:String(b.input||'srgb').slice(0,20),inputName:String(b.inputName||'').slice(0,60),size:n,lut:b.lut,neutral:b.neutral,tools,recipe:String(b.recipe||'').slice(0,20000),at:Date.now()};
  await mkdir(DATA,{recursive:true});await writeFile(J('look.json'),JSON.stringify(look));return {name:look.name};}
const TOOLS=new Set(['ChangeDepth','BrightnessContrast','ColorGain','ChannelBoolean','EllipseMask','Blur','FilmGrain','Transform','ErodeDilate','BetterResize']);
export const look=async()=>{try{return JSON.parse(await readFile(J('look.json'),'utf8'));}catch{throw Error('No look has been sent yet. In Prelight, open the DaVinci page and press Send.');}};
const past=async()=>{try{return JSON.parse(await readFile(J('applied.json'),'utf8'));}catch{return {};}};
export const cubeText=(l,k=1)=>{const n=l.size,o=[`TITLE "${l.name.replace(/"/g,'')}"`,`LUT_3D_SIZE ${n}`];for(let i=0;i<n**3;i++)o.push([0,1,2].map(c=>{const a=l.neutral[i*3+c];return (a+(l.lut[i*3+c]-a)*k).toFixed(6);}).join(' '));return o.join('\n')+'\n';};
async function putLut(l,k){const dir=path.join(LUTS,'Prelight');await mkdir(dir,{recursive:true}).catch(()=>{throw Error('Prelight could not write to Resolve’s LUT folder.');});const txt=cubeText(l,k);let h=5381;for(let i=0;i<txt.length;i++)h=(h*33^txt.charCodeAt(i))>>>0;const f=`${slug(l.name)}-${h.toString(36)}.cube`;await writeFile(path.join(dir,f),txt);return 'Prelight/'+f;}
const num=(v,a,b,d)=>{v=v===undefined||v===null||v===''?d:+v;if(!Number.isFinite(v))v=d;return Math.min(b,Math.max(a,v));};
export const which=w=>w===undefined||['current','selected','all'].includes(w)?w||'current':(Array.isArray(w)?w:[w]).map(String).filter(x=>x.length<80).slice(0,300);
export async function apply(o={}){const l=await look(),k=num(o.strength,0,100,100)/100,w=which(o.clips),e=num(o.exposure,-2,2,0),t=num(o.warmth,-50,50,0),ti=num(o.tint,-50,50,0),sat=num(o.saturation,0,200,100)/100;
  const st=await status();if(!st.running)throw Error('DaVinci Resolve is not open. Open it with your project and timeline, then try again.');
  if(st.managed&&!o.colour_management_bypassed)throw Error(`This project uses colour management (${st.colour}), and the look expects ${l.inputName||'ordinary video'}. In Resolve, right-click the clips on the Color page and choose Bypass Color Management. Then tell Prelight that you have done it. Nothing was changed.`);
  const lut=await putLut(l,k),g=2**(e*.45),slope=[g*(1+t*.003+ti*.001),g*(1-ti*.002),g*(1-t*.003+ti*.001)].map(x=>x.toFixed(5)).join(' '),trim=!!(e||t||ti||sat!==1),prev=await past();
  const ids=(await run(`result=[c.GetUniqueId() for t,i,c in pick(A['w'])]`,{w}));if(!ids.length)throw Error(w==='selected'?'No clips are selected on the timeline.':w==='current'?'The playhead is not on a clip.':'None of those clips are on this timeline.');
  const out=[];for(let i=0;i<ids.length;i+=12){const part=await run(`p.RefreshLUTList()
o=[]
for t,i,c in pick(A['w']):
    u=c.GetUniqueId(); r={'id':u,'clip':c.GetName(),'track':t,'number':i,'ok':False,'notes':[]}; o.append(r)
    if not c.GetMediaPoolItem(): r['notes'].append('Not a picture clip, so it was skipped.'); continue
    names=c.GetVersionNameList(0) or []
    was=cur(c); mine=was.startswith('Prelight: ')
    back=A['prev'].get(u) if mine else was
    if mine:
        if back not in names: back=next((n for n in names if not n.startswith('Prelight: ')),None)
        if not back or not c.LoadVersionByName(back,0): r['notes'].append('The grade underneath could not be found, so nothing was changed.'); continue
    typ=(c.GetCurrentVersion() or {}).get('versionType',0)
    name='Prelight: '+A['name']; k=2
    while name in (c.GetVersionNameList(0) or []): name='Prelight: '+A['name']+' '+str(k); k+=1
    if not c.AddVersion(name,0) or cur(c)!=name: r['notes'].append('Resolve would not add a new grade version, so nothing was changed.'); c.LoadVersionByName(was,0) if mine else None; continue
    g=c.GetNodeGraph(); n=g.GetNumNodes(); tools=g.GetToolsInNode(n) or []
    bad=None
    if any(x.startswith('LUT') or x.startswith('OFX') for x in tools): bad='The last node already holds a LUT or an effect. Add an empty node at the end (Option+S on the Color page) and run this again.'
    elif A['trim'] and any('Primary' in x or 'Saturation' in x for x in tools): bad='The last node already has colour corrections, so exposure and warmth could not be nudged there. Add an empty node at the end (Option+S), or apply without nudges.'
    elif A['trim'] and not c.SetCDL({'NodeIndex':n,'Slope':A['slope'],'Offset':'0 0 0','Power':'1 1 1','Saturation':A['sat']}): bad='Resolve did not accept the exposure and warmth change.'
    elif not g.SetLUT(n,A['lut']): bad='Resolve did not accept the LUT.'
    if bad:
        c.LoadVersionByName(was if mine else back,0 if mine else typ); c.DeleteVersionByName(name,0); r['notes'].append(bad); continue
    if not g.GetNodeLabel(n): g.SetNodeLabel(n,'Prelight look')
    if mine:
        c.DeleteVersionByName(was,0)
        want='Prelight: '+A['name']
        if name!=want and want not in (c.GetVersionNameList(0) or []) and c.RenameVersionByName(name,want,0): name=want
    r.update(ok=True,version=name,previous=back)
    if n>1: r['notes'].append('Placed on node '+str(n)+' of '+str(n)+'. Check that it is the last one in the chain.')
    have=c.GetFusionCompNameList() or []
    if LENS in have and usable(c): clear(c)
    if A['tools'] and ([h for h in have if h!=LENS] or (LENS in have and not usable(c))): r['notes'].append('This clip already has Fusion work, so glow, lens effects and grain were left out.')
    elif A['tools']:
        if LENS not in have:
            c.AddFusionComp(); c.RenameFusionCompByName((c.GetFusionCompNameList() or [])[-1],LENS)
        x=c.GetFusionCompByName(LENS)
        try:
            T={'In':x.FindTool('MediaIn1')}; out=x.FindTool('MediaOut1')
            for j,d in enumerate(A['tools']):
                z=x.AddTool(d['t'],j+1,1); z.SetAttrs({'TOOLS_Name':d['n']}); T[d['n']]=z
                for a,b in d['set'].items(): z.SetInput(a,b)
                for a,b in d['ex'].items(): getattr(z,a).SetExpression(b)
                for a,b in d['link'].items(): z.ConnectInput(a,T[b])
            out.ConnectInput('Input',T[A['tools'][-1]['n']]); r['lens']=True
        except Exception as err:
            clear(c); r['notes'].append('Glow and grain could not be added: '+str(err)[:120])
result=o`,{w:ids.slice(i,i+12),prev,name:l.name,lut,slope,sat,trim,tools:o.lens===false?[]:l.tools});for(const r of part)if(r.ok)prev[r.id]=r.previous;await writeFile(J('applied.json'),JSON.stringify(prev));out.push(...part);}
  return {look:l.name,strength:Math.round(k*100),applied:out.filter(r=>r.ok).length,skipped:out.filter(r=>!r.ok).length,clips:out};}
export async function undo(o={}){const prev=await past(),r=await run(`o=[]
for t,i,c in pick(A['w']):
    was=cur(c)
    if not was.startswith('Prelight: '): continue
    names=c.GetVersionNameList(0) or []; back=A['prev'].get(c.GetUniqueId())
    if back not in names: back=next((n for n in names if not n.startswith('Prelight: ')),None)
    ok=bool(back) and c.LoadVersionByName(back,0)
    if ok:
        c.DeleteVersionByName(was,0)
        if LENS in (c.GetFusionCompNameList() or []): clear(c)
    o.append({'id':c.GetUniqueId(),'clip':c.GetName(),'ok':ok,'now':cur(c)})
result=o`,{w:which(o.clips),prev});for(const x of r)if(x.ok)delete prev[x.id];await mkdir(DATA,{recursive:true});await writeFile(J('applied.json'),JSON.stringify(prev));return {restored:r.filter(x=>x.ok).length,clips:r};}
const exec=(c,a)=>new Promise((r,j)=>{const p=spawn(c,a,{stdio:'ignore'});p.on('error',j);p.on('exit',x=>x?j(Error('exit '+x)):r());});
// Numbers come from this computer. The picture itself is returned only when the person allowed it.
export async function check({picture=false}={}){let c;for(let i=0;;i++)try{c=await tool('get_image',{source:'timeline_item',max_dimension:768});break;}catch(e){if(i>2||!/out of range/i.test(e.message))throw e;await new Promise(r=>setTimeout(r,500));} // a busy Resolve can lag behind the playhead
  const im=c.find(x=>x.type==='image');if(!im)throw Error('Resolve did not return a frame. Put the playhead on a clip.');const out={};
  if(process.platform==='darwin'){const d=await mkdtemp(path.join(os.tmpdir(),'prelight-'));try{const a=path.join(d,'a.'+(im.mimeType||'image/png').split('/')[1]),b=path.join(d,'b.bmp');await writeFile(a,Buffer.from(im.data,'base64'));await exec('/usr/bin/sips',['-s','format','bmp','-Z','160',a,'--out',b]);const q=await readFile(b),off=q.readUInt32LE(10),w=q.readInt32LE(18),h=Math.abs(q.readInt32LE(22)),bp=q.readUInt16LE(28)/8,st=(w*bp+3)&~3,Y=[],s=[0,0,0];for(let y=0;y<h;y++)for(let x=0;x<w;x++){const o=off+y*st+x*bp,R=q[o+2],G=q[o+1],B=q[o];s[0]+=R;s[1]+=G;s[2]+=B;Y.push(.2126*R+.7152*G+.0722*B);}Y.sort((a,b)=>a-b);const at=f=>Math.round(Y[Math.floor((Y.length-1)*f)]/2.55),n=w*h;Object.assign(out,{black_percent:at(.01),middle_percent:at(.5),white_percent:at(.99),average_rgb_percent:s.map(v=>+(v/n/2.55).toFixed(1)),red_minus_blue:+((s[0]-s[2])/n/2.55).toFixed(1)});}finally{await rm(d,{recursive:true,force:true});}}
  return {numbers:out,image:picture?{data:im.data,mimeType:im.mimeType||'image/png'}:null};}
export async function goto(id){return run(`result={'ok':False}
for t,i,c in pick([A['id']]):
    f=int(c.GetStart()+c.GetDuration()/2); s=tl.GetStartFrame(); r=float(tl.GetSetting('timelineFrameRate') or 24); n=int(round(r)); tc=tl.GetStartTimecode(); h,m,sec,fr=[int(x) for x in tc.replace(';',':').split(':')]
    q=((h*60+m)*60+sec)*n+fr+(f-s); result={'ok':bool(tl.SetCurrentTimecode('%02d:%02d:%02d:%02d'%(q//n//3600,q//n//60%60,q//n%60,q%n))),'clip':c.GetName()}`,{id:String(id).slice(0,80)});}
