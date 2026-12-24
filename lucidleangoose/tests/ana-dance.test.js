import test from 'node:test'
import assert from 'node:assert/strict'
import { dancer, measure } from '../rummage/dance-page/watch.mjs'

// The published network and program with the music of the app (song 102, house, no page and no picture). Record: docs/people-body/dance.md.
test('Ana dances 20 s with steps, stops with the music and stays on her feet after a push', async () => {
  const d = await dancer(); d.stand(1); d.song(102, 0, 0.2)
  const moments = d.dance(20), a = measure(moments), last = moments.at(-1)
  assert.ok(moments.every((m) => m.finite), 'all numbers are finite')
  assert.ok(!a.fell, 'no fall')
  assert.ok(a.steps[0] >= 4 && a.steps[1] >= 4, 'steps of each foot: ' + a.steps)
  assert.ok(a.sideBend < 5, 'side bend of the trunk, worst mean over 4 s: ' + a.sideBend)
  assert.ok(Math.abs(last.hears - d.tempo()) < 4 && last.sure > 0.8, `hears ${last.hears} for ${d.tempo()}, sure ${last.sure}`)
  const quiet = measure(d.silence(5))
  assert.ok(!quiet.fell && quiet.lastSpeed < 3, 'still after the music: ' + quiet.lastSpeed + ' cm/s')
  d.dance(3); d.push(14, 14 * 0.3); const pushed = measure(d.dance(4))
  assert.ok(!pushed.fell, 'stands after a push of 14 N s')
})
