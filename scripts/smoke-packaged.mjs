/** Launches the packaged app for this platform and proves the real interface, picture engine, storage and agent tools work. */
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { _electron } from '@playwright/test'

const found = { darwin: ['release/mac-universal/Prelight.app/Contents/MacOS/Prelight', 'release/mac-arm64/Prelight.app/Contents/MacOS/Prelight'], win32: ['release/win-unpacked/Prelight.exe'], linux: ['release/linux-unpacked/prelight'] }[process.platform].map((p) => resolve(p)).find(existsSync)
if (!found) throw new Error(`No packaged app in release/: ${readdirSync('release')}`)
const data = mkdtempSync(join(tmpdir(), 'prelight-smoke-')), errors = []
const args = process.env.CI ? ['--enable-unsafe-swiftshader', ...(process.platform === 'linux' ? ['--ignore-gpu-blocklist'] : [])] : []
const launch = async () => {
  const app = await _electron.launch({ executablePath: found, args, timeout: 60000, env: { ...process.env, PRELIGHT_E2E: '1', PRELIGHT_OFFLINE: '1', PRELIGHT_USER_DATA: data } })
  const page = await app.firstWindow()
  page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await page.waitForFunction(() => window.__prelight?.ready, null, { timeout: 90000 })
  return { app, page }
}
let { app, page } = await launch()
const info = await page.evaluate(async () => {
  const p = window.__prelight, px = (s) => { const [w, h] = p.dims(s, 320); p.paint(p.th, s, w, h); return p.grab(p.th.canvas, w, h).data.slice() }
  const a = px(p.newState()); p.choose('recipe', 'neonrain'); const b = px(p.S)
  let d = 0; for (let i = 0; i < a.length; i++) d += Math.abs(a[i] - b[i])
  p.commit(); document.querySelector('button.brand').click()
  const status = await (await fetch('/api/status', { headers: { 'x-prelight': '1' } })).json(), about = document.querySelector('dialog.about').innerText
  document.querySelector('dialog.about').close(); await document.fonts.ready
  // The panel is tucked away on small screens and fills in with the next picture, so read its text rather than what is visible.
  let prompt = 0; for (let i = 0; i < 100 && prompt < 200; i++) { prompt = document.querySelector('#side .ptext').textContent.length; await new Promise((r) => setTimeout(r, 100)) }
  return { change: +(d / a.length).toFixed(1), frames: p.frames.length, look: p.S.look, prompt, node: typeof window.require, about: /Sam Wasserman/.test(about) && /Version \d/.test(about), font: document.fonts.check('600 20px "Barlow Condensed"'), status }
})
if (process.argv[2]) await page.screenshot({ path: process.argv[2] })
await app.close()
;({ app, page } = await launch())
const kept = await page.evaluate(() => window.__prelight.S.look)
await app.close()
const tools = await new Promise((done, bad) => {
  const p = spawn(info.status.node, [info.status.mcp], { env: { ...process.env, ...info.status.env }, stdio: ['pipe', 'pipe', 'inherit'] }); let o = ''
  const k = setTimeout(() => { p.kill(); bad(new Error('agent tools did not answer: ' + o)) }, 20000)
  p.stdout.on('data', (d) => { o += d; const m = o.split('\n').find((l) => l.includes('"id":2')); if (m) { clearTimeout(k); p.stdin.end(); p.kill(); done(JSON.parse(m).result.tools.length) } })
  for (const m of [{ id: 1, method: 'initialize', params: {} }, { id: 2, method: 'tools/list' }]) p.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...m }) + '\n')
})
const result = { ...info, status: info.status.version, kept, tools, inside: dirname(info.status.mcp).includes('unpacked') }
if (info.change < 3 || info.frames !== 7 || info.prompt < 200 || info.node !== 'undefined' || !info.about || !info.font || kept !== info.look || tools !== 7 || errors.length) throw new Error(JSON.stringify({ result, errors }))
console.log('Packaged app OK', result)
