// Prelight brand art, drawn as layered SVG and rasterised by render.mjs.
// 1024 canvas with the macOS icon grid (824 body, 100 margin). Lettering is Barlow Condensed (SIL Open Font License 1.1).
import { readFileSync } from 'node:fs'

const RED = '#e5483a', BONE = '#efe9dc'
const font = (w) => readFileSync(new URL(`../../public/fonts/barlow-condensed-latin-${w}-normal.woff2`, import.meta.url)).toString('base64')
export const fontCss = [500, 600].map((w) => `@font-face{font-family:"BC";font-weight:${w};src:url(data:font/woff2;base64,${font(w)}) format("woff2")}`).join('')

/** Continuous-corner rounded square. */
export function squircle(x, y, s, r) {
  const e = x + s, b = y + s
  const [a, c, d, f, g, h, i, j, l] = [1.528665, 1.088493, 0.868407, 0.669934, 0.065496, 0.631494, 0.074911, 0.372824, 0.169059].map((v) => +(v * r).toFixed(3))
  const corner = (px, py, ux, uy, vx, vy) => {
    const p = (m, n) => `${(px + ux * m + vx * n).toFixed(2)} ${(py + uy * m + vy * n).toFixed(2)}`
    return `L${p(a, 0)}C${p(c, 0)} ${p(d, 0)} ${p(f, g)}L${p(h, i)}C${p(j, l)} ${p(l, j)} ${p(i, h)}C${p(0, d)} ${p(0, c)} ${p(0, a)}`
  }
  return `M${x + a} ${y}` + corner(e, y, -1, 0, 0, 1) + corner(e, b, 0, -1, -1, 0) + corner(x, b, 1, 0, 0, -1) + corner(x, y, 0, 1, 1, 0) + 'Z'
}
const pol = (r, deg) => { const a = (deg - 90) * Math.PI / 180; return [+(512 + r * Math.cos(a)).toFixed(2), +(512 + r * Math.sin(a)).toFixed(2)] }

const defs = `
  <linearGradient id="body" x1=".2" y1="0" x2=".75" y2="1"><stop offset="0" stop-color="#4b4b4d"/><stop offset=".35" stop-color="#29292b"/><stop offset="1" stop-color="#0f0f10"/></linearGradient>
  <linearGradient id="rim" x1=".12" y1="0" x2=".88" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".22" stop-color="#aab4c0" stop-opacity=".4"/><stop offset=".55" stop-color="#000" stop-opacity=".2"/><stop offset=".85" stop-color="#ff9a4a" stop-opacity=".35"/><stop offset="1" stop-color="#ffb066" stop-opacity=".9"/></linearGradient>
  <linearGradient id="well" x1="0" y1=".25" x2="1" y2=".75"><stop offset="0" stop-color="#17212b"/><stop offset=".5" stop-color="#121213"/><stop offset="1" stop-color="#2c1a0e"/></linearGradient>
  <linearGradient id="wellRim" x1=".2" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".9"/><stop offset=".5" stop-color="#000" stop-opacity=".3"/><stop offset="1" stop-color="#ffc08a" stop-opacity=".5"/></linearGradient>
  <linearGradient id="barrel" x1=".15" y1="0" x2=".85" y2="1"><stop offset="0" stop-color="#8b9096"/><stop offset=".28" stop-color="#3b3d40"/><stop offset=".62" stop-color="#141415"/><stop offset="1" stop-color="#6b533f"/></linearGradient>
  <linearGradient id="bezel" x1=".2" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#2f3134"/><stop offset=".5" stop-color="#151516"/><stop offset="1" stop-color="#0a0a0a"/></linearGradient>
  <linearGradient id="lip" x1=".2" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#000"/><stop offset=".55" stop-color="#26282a"/><stop offset="1" stop-color="#d9c2a8"/></linearGradient>
  <radialGradient id="cool" gradientUnits="userSpaceOnUse" cx="470" cy="500" r="235"><stop offset="0" stop-color="#7fb3c8"/><stop offset=".42" stop-color="#2d6780"/><stop offset=".78" stop-color="#123244"/><stop offset="1" stop-color="#06121a"/></radialGradient>
  <radialGradient id="warm" gradientUnits="userSpaceOnUse" cx="552" cy="520" r="235"><stop offset="0" stop-color="#ffd58a"/><stop offset=".4" stop-color="#f0862f"/><stop offset=".78" stop-color="#8f2f14"/><stop offset="1" stop-color="#2a0c06"/></radialGradient>
  <radialGradient id="core"><stop offset="0" stop-color="#fffdf4"/><stop offset=".45" stop-color="#ffe9bd"/><stop offset="1" stop-color="#ffc56b"/></radialGradient>
  <radialGradient id="bloom"><stop offset="0" stop-color="#fff1cf" stop-opacity=".95"/><stop offset=".4" stop-color="#ffc77a" stop-opacity=".35"/><stop offset="1" stop-color="#ff9a3a" stop-opacity="0"/></radialGradient>
  <radialGradient id="glassEdge"><stop offset=".72" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".8"/></radialGradient>
  <linearGradient id="gloss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity=".02"/></linearGradient>
  <linearGradient id="halo" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#3f9ec4"/><stop offset="1" stop-color="#ff8b35"/></linearGradient>
  ${[2, 6, 14, 30, 46].map((s) => `<filter id="b${s}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${s}"/></filter>`).join('')}
  <filter id="wax" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="3" seed="11" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="9" xChannelSelector="R" yChannelSelector="G" result="d"/><feTurbulence type="fractalNoise" baseFrequency=".03 .3" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -6 4.6" result="g"/><feComposite in="d" in2="g" operator="in"/></filter>
  <clipPath id="glass"><circle cx="512" cy="512" r="204"/></clipPath>
  <path id="ringText" d="M512 512m-244 0a244 244 0 1 1 488 0a244 244 0 1 1 -488 0"/>`

// One loop by hand: starts top left, runs round, overshoots its own start.
const LOOP = 'M236 392C268 214 452 128 618 158C806 192 902 356 884 532C866 724 712 872 518 872C318 872 152 742 146 548C141 392 236 252 402 196'

function knurl() { let s = ''; for (let i = 0; i < 96; i++) { const a = i * 3.75, [x1, y1] = pol(292, a), [x2, y2] = pol(326, a); s += `M${x1} ${y1}L${x2} ${y2}` } return s }
function iris(r, turn = 8, n = 9) { const pts = Array.from({ length: n }, (_, i) => pol(r, turn + i * 360 / n)); return 'M' + pts.map((p) => p.join(' ')).join('L') + 'Z' }
function blades() { let s = ''; for (let i = 0; i < 9; i++) { const [x, y] = pol(92, 8 + i * 40), [u, v] = pol(206, 8 + i * 40 + 58); s += `M${x} ${y}L${u} ${v}` } return s }

export const lens = `
  <circle cx="512" cy="536" r="334" fill="#000" opacity=".7" filter="url(#b14)"/>
  <circle cx="512" cy="512" r="330" fill="url(#barrel)"/>
  <path d="${knurl()}" stroke="#050505" stroke-opacity=".75" stroke-width="9" stroke-linecap="round"/>
  <path d="${knurl()}" stroke="#fff" stroke-opacity=".13" stroke-width="2.500" transform="rotate(1.1 512 512)"/>
  <circle cx="512" cy="512" r="288" fill="url(#bezel)"/><circle cx="512" cy="512" r="288" fill="none" stroke="url(#lip)" stroke-width="5"/>
  <text font-family="BC" font-weight="600" font-size="37" letter-spacing="7.500" fill="${BONE}"><textPath href="#ringText" startOffset="25%" text-anchor="middle">PRELIGHT  ·  PRIME  50mm  T1.3</textPath></text>
  <circle cx="512" cy="757" r="8.500" fill="${RED}"/>
  <circle cx="512" cy="512" r="216" fill="#040404"/><circle cx="512" cy="512" r="211" fill="none" stroke="url(#lip)" stroke-width="7"/>
  <g clip-path="url(#glass)">
    <rect x="300" y="300" width="212" height="424" fill="url(#cool)"/><rect x="512" y="300" width="212" height="424" fill="url(#warm)"/>
    <path d="${blades()}" stroke="#000" stroke-opacity=".42" stroke-width="7"/><path d="${blades()}" stroke="#fff" stroke-opacity=".17" stroke-width="2" transform="translate(-2 -3)"/>
    <circle cx="512" cy="512" r="190" fill="url(#bloom)"/>
    <path d="${iris(94)}" fill="url(#core)" stroke="#fff8e4" stroke-width="3"/>
    <rect x="510.500" y="300" width="3" height="424" fill="#fff" opacity=".6"/>
    <circle cx="512" cy="512" r="205" fill="url(#glassEdge)"/>
    <path d="M330 470C346 366 436 316 540 326C452 346 392 400 372 486C360 520 326 508 330 470Z" fill="url(#gloss)"/>
    <ellipse cx="628" cy="626" rx="26" ry="15" transform="rotate(-42 628 626)" fill="#ffe2ae" opacity=".62" filter="url(#b2)"/>
    <circle cx="592" cy="672" r="9" fill="#ff9fd0" opacity=".5" filter="url(#b2)"/>
  </g>`
const mark = `<path d="${LOOP}" fill="none" stroke="#000" stroke-opacity=".55" stroke-width="34" stroke-linecap="round" transform="translate(5 12)" filter="url(#b6)"/>
  <path d="${LOOP}" fill="none" stroke="${RED}" stroke-width="31" stroke-linecap="round" filter="url(#wax)"/>`

export function iconSvg({ viewBox = '0 0 1024 1024', size = 1024 } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${viewBox}"><defs><style>${fontCss}</style>${defs}</defs>
  <path d="${squircle(100, 100, 824, 185)}" fill="url(#body)"/>
  <path d="${squircle(103, 103, 818, 183)}" fill="none" stroke="url(#rim)" stroke-width="6"/>
  <path d="${squircle(133, 133, 758, 160)}" fill="url(#well)"/>
  <clipPath id="wc"><path d="${squircle(133, 133, 758, 160)}"/></clipPath>
  <g clip-path="url(#wc)"><circle cx="512" cy="512" r="352" fill="none" stroke="url(#halo)" stroke-width="70" opacity=".5" filter="url(#b46)"/><path d="${squircle(133, 133, 758, 160)}" fill="none" stroke="#000" stroke-width="46" opacity=".6" filter="url(#b14)"/></g>
  <path d="${squircle(134.5, 134.5, 755, 159)}" fill="none" stroke="url(#wellRim)" stroke-width="3"/>
  ${lens}${mark}</svg>`
}

/** Flat drawing for 16 to 64 px and for the app header. Half lit, circled. */
export const markSvg = ({ size = 64, small = false } = {}) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64"><rect x="1" y="1" width="62" height="62" rx="14" fill="#1b1b1c" stroke="#4a4a4d" stroke-width="${small ? 2 : 1.4}"/><circle cx="32" cy="32" r="${small ? 17 : 16}" fill="#2f7590"/><path d="M32 ${small ? 15 : 16}a${small ? 17 : 16} ${small ? 17 : 16} 0 0 1 0 ${small ? 34 : 32}z" fill="#f08a34"/><circle cx="32" cy="32" r="${small ? 7 : 6.5}" fill="#fff3d6"/><path d="${small ? 'M10 27C13 12 27 6 39 9c14 4 19 18 14 30C48 52 33 58 21 52C10 47 6 36 11 24' : 'M10 30C11 14 26 6 40 9c14 4 20 19 14 32C48 54 32 59 19 52C9 46 6 33 13 21'}" fill="none" stroke="${RED}" stroke-width="${small ? 6 : 4}" stroke-linecap="round"/></svg>`

function scene(w, h, icon, x, tw, y, extra = '') {
  const px = tw / 8.05
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><style>${fontCss}text{font-family:BC}</style>
  <radialGradient id="bg" gradientUnits="userSpaceOnUse" cx="${w * .25}" cy="${h * .4}" r="${w * .8}"><stop offset="0" stop-color="#1e1e20"/><stop offset=".5" stop-color="#121213"/><stop offset="1" stop-color="#090909"/></radialGradient>
  <radialGradient id="hc"><stop offset="0" stop-color="#3a9cc2" stop-opacity=".2"/><stop offset="1" stop-color="#3a9cc2" stop-opacity="0"/></radialGradient>
  <radialGradient id="hw"><stop offset="0" stop-color="#ff8a34" stop-opacity=".24"/><stop offset="1" stop-color="#ff8a34" stop-opacity="0"/></radialGradient>
  <linearGradient id="wl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8fc4d8"/><stop offset=".36" stop-color="#e8eef0"/><stop offset=".6" stop-color="#ffe9c4"/><stop offset="1" stop-color="#f59443"/></linearGradient>
  <linearGradient id="rl"><stop offset="0" stop-color="${RED}" stop-opacity="0"/><stop offset=".25" stop-color="${RED}"/></linearGradient><linearGradient id="rr"><stop offset=".75" stop-color="${RED}"/><stop offset="1" stop-color="${RED}" stop-opacity="0"/></linearGradient>
  <filter id="sh" x="-10%" y="-40%" width="120%" height="200%"><feGaussianBlur stdDeviation="6"/></filter></defs>
  <rect width="${w}" height="${h}" fill="url(#bg)"/><ellipse cx="${icon.x}" cy="${icon.y + icon.s / 2}" rx="${icon.s}" ry="${icon.s * .9}" fill="url(#hc)"/><ellipse cx="${icon.x + icon.s}" cy="${icon.y + icon.s / 2}" rx="${icon.s}" ry="${icon.s * .9}" fill="url(#hw)"/>
  <image href="ICON" x="${icon.x - icon.s * 100 / 824}" y="${icon.y - icon.s * 100 / 824}" width="${icon.s * 1024 / 824}" height="${icon.s * 1024 / 824}"/>
  <g font-weight="600" font-size="${px * 2.78}" textLength="1"><text x="${x}" y="${y + 6}" textLength="${tw}" fill="#000" opacity=".85" filter="url(#sh)">Prelight</text><text x="${x}" y="${y}" textLength="${tw}" fill="url(#wl)">Prelight</text></g>
  ${extra}
  <rect x="${x}" y="${y + 60}" width="${tw / 2 - 24}" height="1.500" fill="url(#rl)"/><rect x="${x + tw / 2 + 24}" y="${y + 60}" width="${tw / 2 - 24}" height="1.500" fill="url(#rr)"/><circle cx="${x + tw / 2}" cy="${y + 60.75}" r="7" fill="none" stroke="${RED}" stroke-width="3.500"/>
  <text x="${x}" y="${y + 114}" textLength="${tw}" font-weight="500" font-size="39" fill="#d8d5cf">TEST<tspan fill="${RED}">.</tspan> COMPARE<tspan fill="${RED}">.</tspan> PROMPT<tspan fill="${RED}">.</tspan> GRADE<tspan fill="${RED}">.</tspan></text>
  <text x="${x + tw * .14}" y="${y + 156}" textLength="${tw * .72}" font-weight="500" font-size="27" fill="${RED}">FOR FILMMAKERS. LOCAL-FIRST.</text></svg>`
}
export const bannerSvg = () => scene(1214, 490, { x: 38, y: 48, s: 394 }, 484, 672, 244)
export const socialSvg = () => scene(1280, 640, { x: 76, y: 108, s: 424 }, 560, 636, 300)
