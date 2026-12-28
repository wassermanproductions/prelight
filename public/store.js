let dbp;const db=()=>dbp??=new Promise((r,j)=>{const q=indexedDB.open('prelight',1);q.onupgradeneeded=()=>{q.result.createObjectStore('frames',{keyPath:'id'});q.result.createObjectStore('kv');};q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error);});
const tx=async(s,m,f)=>{const d=await db();return new Promise((r,j)=>{const t=d.transaction(s,m),q=f(t.objectStore(s));t.oncomplete=()=>r(q?.result);t.onerror=t.onabort=()=>j(t.error);});};
export const putFrame=f=>tx('frames','readwrite',s=>s.put(f)),delFrame=id=>tx('frames','readwrite',s=>s.delete(id)),allFrames=()=>tx('frames','readonly',s=>s.getAll()),put=(k,v)=>tx('kv','readwrite',s=>s.put(v,k)),get=k=>tx('kv','readonly',s=>s.get(k));
const H={'x-prelight':'1'};
export async function api(p,o={}){let r;try{r=await fetch('/api/'+p,{...o,headers:{...H,...o.headers}});}catch{throw Error('Prelight’s local server is not running. Start it again and retry.');}if(!r.ok){let m='Request failed.';try{m=(await r.json()).error||m;}catch{}throw Error(m);}return r;}
export const status=()=>api('status').then(r=>r.json()).catch(()=>({claude:false}));
export const fetchImage=url=>api('fetch',{method:'POST',body:JSON.stringify({url})}).then(r=>r.blob());
export const convert=(blob,ext)=>api('convert?ext='+encodeURIComponent(ext),{method:'POST',body:blob}).then(r=>r.blob());
export const describeFrame=blob=>api('describe',{method:'POST',body:blob}).then(r=>r.json());
export function save(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),20000);}
