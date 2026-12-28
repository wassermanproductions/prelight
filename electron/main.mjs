// Prelight desktop shell. Runs the local server on a private port and shows it at prelight://app/,
// so saved pictures and takes stay put whatever port the server gets.
import { app, BrowserWindow, Menu, protocol, session, shell } from 'electron'
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { delimiter, join } from 'node:path'

const E2E = process.env.PRELIGHT_E2E === '1', MAC = process.platform === 'darwin', APP = 'prelight://app/'
const LINKS = ['https://github.com/wassermanproductions/', 'https://wassermanproductions.com', 'https://wasserman.ai', 'https://ko-fi.com/samwasserman']
if (process.env.PRELIGHT_USER_DATA) app.setPath('userData', process.env.PRELIGHT_USER_DATA)
process.env.PRELIGHT_DATA ||= join(app.getPath('userData'), 'look')
// Apps opened from the Dock or Start menu do not see the shell's PATH, where Claude Code and Codex usually live.
if (process.platform !== 'win32') process.env.PATH = [...new Set([...(process.env.PATH || '').split(delimiter), '/opt/homebrew/bin', '/usr/local/bin', join(homedir(), '.local/bin'), join(homedir(), '.claude/local')])].filter(Boolean).join(delimiter)

protocol.registerSchemesAsPrivileged([{ scheme: 'prelight', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }])
let win = null, base = '', server = null
const send = (what) => win?.webContents.executeJavaScript(`dispatchEvent(new CustomEvent('prelight-menu',{detail:${JSON.stringify(what)}}))`, true).catch(() => {})
const open = (url) => { if (LINKS.some((l) => url === l || url.startsWith(l.endsWith('/') ? l : l + '/'))) void shell.openExternal(url) }

async function relay(req) {
  const u = new URL(req.url)
  if (u.host !== 'app') return new Response('Not found', { status: 404 })
  const headers = {}
  for (const k of ['x-prelight', 'content-type', 'accept']) if (req.headers.get(k)) headers[k] = req.headers.get(k)
  const body = req.method === 'POST' ? Buffer.from(await req.arrayBuffer()) : undefined
  try { return await fetch(base + u.pathname + u.search, { method: req.method, headers, body }) } catch { return new Response('{"error":"Prelight stopped answering. Close it and open it again."}', { status: 502 }) }
}

const stateFile = () => join(app.getPath('userData'), 'window.json')
function create() {
  let s = {}
  try { s = JSON.parse(readFileSync(stateFile(), 'utf8')) } catch { /* first run */ }
  const n = (v, lo, d) => (Number.isFinite(v) && v >= lo ? Math.round(v) : d)
  win = new BrowserWindow({
    width: n(s.width, 900, 1480), height: n(s.height, 600, 940), minWidth: 900, minHeight: 600, show: false, title: 'Prelight', backgroundColor: '#141414',
    ...(MAC || !existsSync(join(import.meta.dirname, '../build/icon.png')) ? {} : { icon: join(import.meta.dirname, '../build/icon.png') }),
    webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, spellcheck: false },
  })
  if (s.max) win.maximize()
  win.once('ready-to-show', () => win?.show())
  win.on('close', () => { try { mkdirSync(app.getPath('userData'), { recursive: true }); writeFileSync(stateFile(), JSON.stringify({ ...win.getNormalBounds(), max: win.isMaximized() })) } catch { /* not worth stopping for */ } })
  win.on('closed', () => { win = null })
  win.webContents.setWindowOpenHandler(({ url }) => { open(url); return { action: 'deny' } })
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith(APP)) { e.preventDefault(); open(url) } })
  win.webContents.on('will-attach-webview', (e) => e.preventDefault())
  void win.loadURL(APP)
}

function menu() {
  const sep = { type: 'separator' }, item = (label, what, accelerator) => ({ label, accelerator, click: () => { if (!win) { create(); return } send(what) } })
  const about = item('About Prelight', 'about'), updates = item('Check for Updates…', 'updates')
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(MAC ? [{ label: 'Prelight', submenu: [about, updates, sep, { role: 'services' }, sep, { role: 'hide' }, { role: 'hideOthers' }, { role: 'unhide' }, sep, { role: 'quit' }] }] : []),
    { label: 'File', submenu: [item('Start Over', 'new', 'CmdOrCtrl+N'), item('Export…', 'export', 'CmdOrCtrl+E'), sep, MAC ? { role: 'close' } : { role: 'quit', label: 'Exit' }] },
    { label: 'Edit', submenu: [{ role: 'undo' }, { role: 'redo' }, sep, { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }] },
    { label: 'View', submenu: [{ role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, sep, { role: 'togglefullscreen' }, ...(app.isPackaged ? [] : [{ role: 'reload' }, { role: 'toggleDevTools' }])] },
    { role: 'windowMenu' },
    { role: 'help', submenu: [item('Shortcuts', 'help'), { label: 'Guide', click: () => open('https://github.com/wassermanproductions/prelight/blob/main/docs/USAGE.md') }, ...(MAC ? [] : [sep, updates, about])] },
  ]))
}

if (!E2E && !app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus() } })
  app.on('window-all-closed', () => { if (!MAC) app.quit() })
  app.on('activate', () => { if (!win && base) create() })
  app.on('will-quit', () => server?.close())
  app.whenReady().then(async () => {
    ({ server } = await import('../server.mjs'))
    await new Promise((ok, bad) => server.once('error', bad).listen(0, '127.0.0.1', ok))
    base = `http://127.0.0.1:${server.address().port}`
    const allow = new Set(['clipboard-sanitized-write', 'fullscreen'])
    session.defaultSession.setPermissionRequestHandler((_w, p, done) => done(allow.has(p)))
    session.defaultSession.setPermissionCheckHandler((_w, p) => allow.has(p))
    session.defaultSession.protocol.handle('prelight', relay)
    menu(); create()
  }).catch((e) => { console.error(e); app.exit(1) })
}
