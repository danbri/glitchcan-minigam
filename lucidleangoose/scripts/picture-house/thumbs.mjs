// Programme previews only. Keep original plates for the studies and projection.
import { mkdirSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import { films, studies, thumbnail } from './programme.mjs'

const pier = new URL('../../docs/studies/picture-house/', import.meta.url)
mkdirSync(new URL('thumbs/', pier), { recursive: true })
let bytes = 0, fullSize = 0
for (const item of [...films, ...studies]) {
  if (!item.image) continue
  const input = new URL(item.image, pier)
  const output = new URL(thumbnail(item), pier)
  if (output.href !== input.href) {
    execFileSync('ffmpeg', [
      '-nostdin', '-loglevel', 'error', '-y', '-i', fileURLToPath(input),
      '-vf', 'scale=216:156:force_original_aspect_ratio=decrease:flags=lanczos',
      '-frames:v', '1', '-c:v', 'libwebp', '-quality', '82', fileURLToPath(output),
    ])
  }
  bytes += statSync(output).size
  fullSize += statSync(input).size
}
console.log('Programme rows in bytes', { fullSize, bytes })
