// Regenerates every Prelight brand asset:  node scripts/art/build.mjs
// Uses the project's own Electron. The .icns step uses iconutil (macOS) and is skipped elsewhere.
import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { squeeze } from './png.mjs'
import { bannerSvg, iconSvg, markSvg, socialSvg } from './art.mjs'

const here = dirname(fileURLToPath(import.meta.url)), root = resolve(here, '../..'), tmp = mkdtempSync(join(tmpdir(), 'prelight-art-'))
let jobs = []
function shot(name, svg, width, height = width, scale = 1) {
  const html = join(tmp, `${name}.html`), out = join(tmp, `${name}.png`)
  writeFileSync(html, `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:transparent;overflow:hidden}svg{display:block}</style>${svg}`)
  jobs.push({ html, out, width, height, scale })
  return out
}
function render() {
  const list = join(tmp, 'jobs.json'), env = { ...process.env }, outs = jobs.map((j) => j.out)
  delete env.ELECTRON_RUN_AS_NODE
  writeFileSync(list, JSON.stringify(jobs)); jobs = []
  execFileSync(createRequire(import.meta.url)('electron'), ['--force-color-profile=srgb', join(here, 'render.mjs'), list], { stdio: ['ignore', 'inherit', 'pipe'], env, timeout: 120000 })
  for (const o of outs) writeFileSync(o, squeeze(readFileSync(o), /banner|social/.test(o)))
}
const img = (from, px) => `<img src="file://${from}" width="${px}" height="${px}" style="display:block">`
const master = shot('master', iconSvg(), 1024, 1024, 2), tight = shot('tight', iconSvg({ viewBox: '84 84 856 856' }), 1024, 1024, 2)
const small = {}
for (const px of [16, 24, 32, 48, 64]) small[px] = shot(`s${px}`, markSvg({ size: px, small: px < 48 }), px)
render()
const mac = { 16: small[16], 32: small[32] }, win = { ...small }
for (const px of [64, 128, 256, 512, 1024]) mac[px] = shot(`m${px}`, img(master, px), px)
for (const px of [128, 256]) win[px] = shot(`w${px}`, img(tight, px), px)
const about = shot('about', img(tight, 512), 512)
const banner = shot('banner', bannerSvg().replace('ICON', `file://${master}`), 1214, 490, 2), social = shot('social', socialSvg().replace('ICON', `file://${master}`), 1280, 640)
render()

for (const d of ['build', 'docs/images', 'public']) mkdirSync(join(root, d), { recursive: true })
writeFileSync(join(root, 'public/icon.svg'), markSvg().replace(/ width="64" height="64"/, ''))
if (process.platform === 'darwin') {
  const set = join(tmp, 'icon.iconset'); mkdirSync(set)
  for (const s of [16, 32, 128, 256, 512]) { copyFileSync(mac[s], join(set, `icon_${s}x${s}.png`)); copyFileSync(mac[s * 2], join(set, `icon_${s}x${s}@2x.png`)) }
  execFileSync('iconutil', ['-c', 'icns', set, '-o', join(root, 'build/icon.icns')])
}
const sizes = [16, 24, 32, 48, 64, 128, 256], data = sizes.map((s) => readFileSync(win[s])), head = Buffer.alloc(6 + 16 * sizes.length)
head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4)
let at = head.length
sizes.forEach((s, i) => { const o = 6 + 16 * i; head[o] = head[o + 1] = s % 256; head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6); head.writeUInt32LE(data[i].length, o + 8); head.writeUInt32LE(at, o + 12); at += data[i].length })
writeFileSync(join(root, 'build/icon.ico'), Buffer.concat([head, ...data]))
for (const [from, to] of [[mac[1024], 'build/icon.png'], [banner, 'docs/images/logo.png'], [social, 'docs/images/social.png'], [about, 'public/about-logo.png']]) copyFileSync(from, join(root, to))
if (process.env.KEEP_ART_TMP) console.log(tmp); else rmSync(tmp, { recursive: true, force: true })
