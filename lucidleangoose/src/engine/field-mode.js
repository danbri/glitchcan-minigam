// A Quest browser can open an ordinary tab without an active XR session.
// Adapter strings may be withheld. Accept an explicit override for A/B tests.
export function fieldPreference(userAgent, info = {}, search = '') {
  const requested = new URLSearchParams(search).get('fields')
  const forced = requested === 'portable' || requested === 'standard'
  const headset = /Oculus|Meta[ -]?Quest|\bQuest\b/i.test(userAgent)
  const adreno = /qualcomm|adreno/i.test([info.vendor, info.architecture, info.description].join(' '))
  return {
    preferred: forced ? requested : headset || adreno ? 'portable' : 'standard',
    check: forced || headset || adreno || /Android/i.test(userAgent),
    forced,
  }
}

// Draw a known reference once. A driver can compile a pipeline successfully
// yet return no fragments. Never require a test readback on every frame.
export async function chooseFields(preference, compile, check) {
  const { preferred, forced } = preference
  const notes = []
  let first
  for (const mode of [preferred, preferred === 'portable' ? 'standard' : 'portable']) {
    let fields
    try {
      fields = await compile(mode)
      first ??= fields
      if (!preference.check && !notes.length) return { ...fields, fieldTest: 'not requested' }
      const result = await check(fields)
      notes.push(mode + ' ' + result.summary)
      if (result.ok) return { ...fields, fieldTest: notes.join(' · ') }
    } catch (error) {
      notes.push(mode + ' ' + String(error?.message ?? error).slice(0, 140))
    }
    if (forced) break
  }
  // A restricted readback should not disable the viewer or the other worlds.
  if (!first) throw Error('Cannot create SDF renderer. ' + notes.join(' · '))
  return { ...first, fieldTest: notes.join(' · '), fieldWarning: true }
}
