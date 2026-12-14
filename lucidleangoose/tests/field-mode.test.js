import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fieldPreference, chooseFields } from '../src/engine/field-mode.js'

const quest = 'Mozilla/5.0 (Linux; Android 14; Quest 3) OculusBrowser/158.0'
const compile = async (fieldMode) => ({ fieldMode })
test('Headset and Adreno selection is independent of the XR session and allows A/B runs', () => {
  assert.equal(fieldPreference(quest).preferred, 'portable')
  assert.equal(fieldPreference('OculusBrowser/158').preferred, 'portable')
  assert.equal(fieldPreference('Meta Quest Browser').preferred, 'portable')
  assert.equal(fieldPreference('Android', { vendor: 'qualcomm' }).preferred, 'portable')
  assert.equal(fieldPreference('Desktop', { architecture: 'Adreno 7xx' }).preferred, 'portable')
  assert.equal(fieldPreference(quest, {}, '?fields=standard').preferred, 'standard')
  assert.equal(fieldPreference('Desktop', {}, '?fields=portable').preferred, 'portable')
  assert.equal(fieldPreference('Desktop').preferred, 'standard')
  assert.equal(fieldPreference('Android').check, true)
})
test('Missing SDF pixels trigger another pipeline even after successful compilation', async () => {
  const choice = await chooseFields(fieldPreference(quest), compile, async (fields) =>
    fields.fieldMode === 'standard'
      ? { ok: true, summary: 'pass' }
      : { ok: false, summary: 'no pixels' },
  )
  assert.equal(choice.fieldMode, 'standard')
  assert.match(choice.fieldTest, /portable no pixels · standard pass/)
})
test('A failed compile can use the independent path without losing unrelated scenes', async () => {
  const choice = await chooseFields(
    fieldPreference('Desktop'),
    async (fieldMode) => {
      if (fieldMode === 'standard') throw Error('compile failure')
      return { fieldMode }
    },
    async () => ({ ok: true, summary: 'pass' }),
  )
  assert.equal(choice.fieldMode, 'portable')
  assert.match(choice.fieldTest, /compile failure/)
})
test('A diagnostic failure preserves the selected pipeline and is exposed in the report', async () => {
  const choice = await chooseFields(fieldPreference(quest), compile, async () => {
    throw Error('readback blocked')
  })
  assert.equal(choice.fieldWarning, true)
  assert.equal(choice.fieldMode, 'portable')
  assert.match(choice.fieldTest, /readback blocked/)
})
