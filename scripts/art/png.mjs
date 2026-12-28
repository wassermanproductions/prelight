// PNG re-encoder, lossless unless `coarse` is set: drops metadata and unused alpha, then compresses harder than the browser does.
import { deflateSync, inflateSync, crc32 } from 'node:zlib'

const paeth = (a, b, c) => { const p = a + b - c, x = Math.abs(p - a), y = Math.abs(p - b), z = Math.abs(p - c); return x <= y && x <= z ? a : y <= z ? b : c }

/** `coarse` rounds bright values (28 and up) to even numbers: invisible, and much smaller for big renders. */
export function squeeze(file, coarse = false) {
  let at = 8, w = 0, h = 0, bpp = 4
  const idat = []
  while (at < file.length) {
    const n = file.readUInt32BE(at), type = file.toString('latin1', at + 4, at + 8), body = file.subarray(at + 8, at + 8 + n)
    if (type === 'IHDR') { w = body.readUInt32BE(0); h = body.readUInt32BE(4); bpp = body[9] === 6 ? 4 : 3; if (body[8] !== 8 || ![2, 6].includes(body[9]) || body[12]) return file }
    if (type === 'IDAT') idat.push(body)
    at += 12 + n
  }
  const raw = inflateSync(Buffer.concat(idat)), row = w * bpp, px = Buffer.alloc(row * h)
  for (let y = 0; y < h; y++) {
    const kind = raw[y * (row + 1)]
    for (let i = 0; i < row; i++) {
      const o = y * row + i, a = i >= bpp ? px[o - bpp] : 0, b = y ? px[o - row] : 0, c = y && i >= bpp ? px[o - row - bpp] : 0
      px[o] = raw[y * (row + 1) + 1 + i] + [0, a, b, (a + b) >> 1, paeth(a, b, c)][kind]
    }
  }
  let opaque = true
  if (bpp === 4) for (let i = 3; i < px.length; i += 4) if (px[i] !== 255) { opaque = false; break }
  const ch = bpp === 4 && !opaque ? 4 : 3, line = w * ch
  const data = ch === bpp ? px : Buffer.alloc(line * h)
  if (ch !== bpp) for (let i = 0, j = 0; i < px.length; i += 4) { data[j++] = px[i]; data[j++] = px[i + 1]; data[j++] = px[i + 2] }
  if (coarse) for (let i = 0; i < data.length; i++) if (data[i] >= 28 && data[i] < 255) data[i] &= 254
  const out = Buffer.alloc((line + 1) * h)
  for (let y = 0; y < h; y++) {
    let best = null, score = Infinity
    for (let kind = 0; kind < 5; kind++) {
      const t = Buffer.alloc(line + 1); t[0] = kind
      let sum = 0
      for (let i = 0; i < line; i++) {
        const o = y * line + i, a = i >= ch ? data[o - ch] : 0, b = y ? data[o - line] : 0, c = y && i >= ch ? data[o - line - ch] : 0
        const v = (data[o] - (kind === 0 ? 0 : kind === 1 ? a : kind === 2 ? b : kind === 3 ? (a + b) >> 1 : paeth(a, b, c))) & 255
        t[i + 1] = v; sum += v < 128 ? v : 256 - v
      }
      if (sum < score) { score = sum; best = t }
    }
    best.copy(out, y * (line + 1))
  }
  const chunk = (type, body) => {
    const b = Buffer.alloc(12 + body.length)
    b.writeUInt32BE(body.length, 0); b.write(type, 4, 'latin1'); body.copy(b, 8)
    b.writeUInt32BE(crc32(b.subarray(4, 8 + body.length)), 8 + body.length)
    return b
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = ch === 4 ? 6 : 2
  return Buffer.concat([file.subarray(0, 8), chunk('IHDR', ihdr), chunk('sRGB', Buffer.from([0])), chunk('IDAT', deflateSync(out, { level: 9, memLevel: 9 })), chunk('IEND', Buffer.alloc(0))])
}
