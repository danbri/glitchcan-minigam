// Eight-bit RGB scanlines, each starting with the PNG filter byte.
import { crc32, deflateSync } from 'node:zlib'

function chunk(id, bytes) {
  const buf = Buffer.alloc(12 + bytes.length)
  buf.writeUInt32BE(bytes.length)
  buf.write(id, 4)
  bytes.copy(buf, 8)
  buf.writeUInt32BE(crc32(buf.subarray(4, -4)), buf.length - 4)
  return buf
}
export function rgbPNG(rgb, W, H) {
  const header = Buffer.alloc(13)
  header.writeUInt32BE(W)
  header.writeUInt32BE(H, 4)
  header.set([8, 2], 8)
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', header),
    chunk('IDAT', deflateSync(rgb)), chunk('IEND', Buffer.alloc(0))])
}
