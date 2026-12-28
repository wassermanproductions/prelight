// Rasterises an HTML/SVG page list in a hidden Electron window.
// usage: electron --force-color-profile=srgb scripts/art/render.mjs jobs.json   (jobs: [{ html, width, height, scale, out }])
import { app, BrowserWindow } from 'electron'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'

app.setPath('userData', join(dirname(process.argv.at(-1)), 'profile'))
app.dock?.hide()
app.on('window-all-closed', () => {})

app.whenReady().then(async () => {
  try {
    const jobs = JSON.parse(readFileSync(process.argv.at(-1), 'utf8'))
    const win = new BrowserWindow({ show: false, width: 800, height: 600, frame: false, transparent: true, webPreferences: { backgroundThrottling: false } })
    const cdp = win.webContents.debugger
    for (const j of jobs) {
      await win.loadURL(pathToFileURL(j.html).href)
      if (!cdp.isAttached()) cdp.attach('1.3')
      await cdp.sendCommand('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } })
      await cdp.sendCommand('Emulation.setDeviceMetricsOverride', { width: j.width, height: j.height, deviceScaleFactor: j.scale, mobile: false })
      const { data } = await cdp.sendCommand('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: j.width, height: j.height, scale: 1 } })
      mkdirSync(dirname(j.out), { recursive: true })
      writeFileSync(j.out, Buffer.from(data, 'base64'))
    }
    app.exit(0)
  } catch (e) { console.error(e); app.exit(1) }
})
