// Takes the README pictures from the real app: node scripts/screenshots.mjs [name]
import { writeFile, mkdir } from 'node:fs/promises'
process.env.PRELIGHT_OFFLINE = '1'
const { open } = await import('../tools/cdp.mjs'), { server } = await import('../server.mjs')
const out = new URL('../docs/images/', import.meta.url), only = process.argv[2]
await mkdir(out, { recursive: true }); await new Promise((r) => server.listen(0, '127.0.0.1', r))
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), b = await open(`http://127.0.0.1:${server.address().port}/`, { w: 1440, h: 900 })
await b.cmd('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1.5, mobile: false })
for (let i = 0; i < 200 && !await b.ev('!!window.__prelight?.ready'); i++) await wait(100)
// name, frame, what to set up
const shots = [
  ['hero', 'station', `p.choose('recipe','nightcity');p.setPage('lens');p.setView('split');`],
  ['wall', 'station', `p.U.wall='look';p.U.cell=200;document.querySelector('#wall').style.setProperty('--cell','200px');p.setPage('look');p.setView('wall');`],
  ['grade', 'chapel', `p.choose('recipe','neonrain');p.setPage('grade');p.setView('single');`],
  ['film', 'fountain', `p.choose('film','5219');p.choose('print','2383');p.setPage('film');p.setView('side');`],
  ['blind', 'station', `p.U.wall='recipe';p.setPage('look');p.setView('blind');`],
  ['davinci', 'chapel', `p.choose('recipe','modernepic');p.setPage('davinci');p.U.tab.davinci='hand';p.setPage('davinci');p.setView('single');`],
  ['about', 'dock', `p.choose('recipe','nightcity');p.setPage('look');p.setView('single');document.querySelector('button.brand').click();`],
]
for (const [name, frame, js] of shots) {
  if (only && only !== name) continue
  await b.ev(`(async()=>{const p=window.__prelight;document.querySelector('dialog[open]')?.close();document.querySelector('#top .hide-s').click();await p.useFrame('sample-${frame}');${js}p.full();document.activeElement?.blur();})()`)
  await wait(name === 'wall' ? 5000 : 3400); await writeFile(new URL(`${name}.png`, out), await b.shot())
}
// Before and after samples, cut from the app's own output.
if (!only || only === 'samples') {
  const url = await b.ev(`(async()=>{const p=window.__prelight,rows=[['station','warbleach'],['station','intimate16'],['dock','modernepic'],['dock','nordicnoir'],['chapel','neonrain'],['chapel','candlelit'],['fountain','romance'],['fountain','spag']],W=640,H=352,c=document.createElement('canvas');c.width=W*3+16;c.height=(H+44)*4;const x=c.getContext('2d');x.fillStyle='#141414';x.fillRect(0,0,c.width,c.height);await document.fonts.load('600 20px "Barlow Condensed"');
   const put=(s,X,Y,t)=>{s.aspect=0;const [w,h]=p.dims(s,1280);p.paint(p.main,s,w,h);const k=Math.max(W/w,H/h);x.save();x.beginPath();x.rect(X,Y,W,H);x.clip();x.imageSmoothingQuality='high';x.drawImage(p.main.canvas,X+(W-w*k)/2,Y+(H-h*k)/2,w*k,h*k);x.restore();x.fillStyle='#d8d5cf';x.font='600 21px "Barlow Condensed"';x.fillText(t,X+2,Y+H+28);};
   for(let i=0;i<4;i++){const f=rows[i*2][0];await p.useFrame('sample-'+f);p.S=p.newState();put(p.newState(),0,i*(H+44),'Original');for(let j=0;j<2;j++){const id=rows[i*2+j][1];p.S=p.newState();p.choose('recipe',id);put(p.S,(j+1)*(W+8),i*(H+44),p.items('recipe').find(r=>r.id===id)?.name||id);}}return c.toDataURL('image/jpeg',.9);})()`)
  await writeFile(new URL('samples.jpg', out), Buffer.from(url.split(',')[1], 'base64'))
}
if (b.logs.length) console.log(b.logs.slice(0, 5)); await b.close(); process.exit(b.logs.length ? 1 : 0)
