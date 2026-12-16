// The kept-state format (src/kept-state.mjs): what is written, what is read back, what is refused,
// and that every document the writer makes is valid RDF under the SHACL shapes in
// vocab/kept-state.ttl, checked with @factoidal/core (parse + shaclValidate). Design:
// docs/pod-achievements-20261216.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse, shaclValidate } from '@factoidal/core';
import { KEPT_STATE_VOCAB, KEPT_STATE_VERSION, keepList, newerKept, readKeptState, writeKeptState } from '../src/kept-state.mjs';

const SHAPES = readFileSync(new URL('../vocab/kept-state.ttl', import.meta.url), 'utf8');
const NAMES = ['earth1_righted', 'earth1_clear', 'parkie_gate', 'saw_breach', 'took_tour', 'goose_here'];
const conforms = async (text) => (await shaclValidate(await parse(text, 'jsonld'), SHAPES, { format: 'turtle' })).conforms;

test('a written document reads back to the same values, kept names only', () => {
  const text = writeKeptState({ app: 'goose', names: NAMES, now: Date.UTC(2026, 11, 16, 3),
    values: { earth1_righted: true, parkie_gate: false, goose_here: 'cab-rank', secret_plot: true, took_tour: 3 } });
  const doc = JSON.parse(text);
  assert.deepEqual(doc['@context'], { '@vocab': KEPT_STATE_VOCAB }, 'inline @vocab only, never a remote context');
  assert.equal(doc.formatVersion, KEPT_STATE_VERSION);
  assert.equal(doc.saved, '2026-12-16T03:00:00.000Z');
  assert.ok(!text.includes('secret_plot'), 'a name not on the keep list is not written');
  const r = readKeptState(text, { app: 'goose', names: NAMES });
  assert.equal(r.ok, true);
  assert.deepEqual(r.values, { earth1_righted: true, parkie_gate: false, goose_here: 'cab-rank', took_tour: 3 });
});

test('the reader refuses by name, and never takes a later version', () => {
  const good = JSON.parse(writeKeptState({ app: 'goose', names: NAMES, values: { earth1_righted: true } }));
  assert.equal(readKeptState('{', {}).reason, 'not-json');
  assert.equal(readKeptState('[]', {}).reason, 'not-kept-state');
  assert.equal(readKeptState(JSON.stringify({ ...good, '@context': 'https://example.org/ctx.jsonld' })).reason, 'not-kept-state');
  assert.equal(readKeptState(JSON.stringify({ ...good, '@context': { '@vocab': KEPT_STATE_VOCAB, x: 'y' } })).reason, 'not-kept-state');
  assert.equal(readKeptState(JSON.stringify({ ...good, formatVersion: 2 })).reason, 'newer-format');
  assert.equal(readKeptState(JSON.stringify({ ...good, formatVersion: 0 })).reason, 'bad-document');
  assert.equal(readKeptState(JSON.stringify(good), { app: 'drift' }).reason, 'wrong-app');
  assert.equal(readKeptState(JSON.stringify({ ...good, variable: [{ name: 'a b', value: 1 }] })).reason, 'bad-document');
  assert.equal(readKeptState(JSON.stringify({ ...good, variable: [{ name: 'x', value: { nested: 1 } }] })).reason, 'bad-document');
  assert.equal(readKeptState(JSON.stringify({ ...good, variable: [{ name: 'x', value: 'y'.repeat(201) }] })).reason, 'bad-document');
  const extra = readKeptState(JSON.stringify(good), { names: ['parkie_gate'] });
  assert.equal(extra.ok, true);
  assert.deepEqual(extra.values, {});
  assert.equal(extra.dropped, 1, 'a name no longer on the keep list is dropped and counted');
});

test('writer refuses a bad app id; keepList cleans the list', () => {
  assert.throws(() => writeKeptState({ app: '../x', names: [], values: {} }), /app id/);
  assert.deepEqual(keepList(['a', 'a', 'b c', 7, '_ok']), ['a', '_ok']);
});

test('newerKept takes the later save, and an ok copy over a refusal', () => {
  const a = { ok: true, saved: '2026-12-16T01:00:00.000Z', values: { x: 1 } };
  const b = { ok: true, saved: '2026-12-16T02:00:00.000Z', values: { x: 2 } };
  assert.equal(newerKept(a, b), b);
  assert.equal(newerKept(b, a), b);
  assert.equal(newerKept({ ok: false }, a), a);
  assert.equal(newerKept(null, null), null);
});

test('Factoidal: every written document parses as JSON-LD and conforms to the SHACL shapes', async () => {
  const docs = [
    writeKeptState({ app: 'goose', names: NAMES, values: {} }),
    writeKeptState({ app: 'goose', names: NAMES, values: { earth1_righted: true, earth1_clear: false } }),
    writeKeptState({ app: 'goose', names: NAMES, values: { goose_here: 'cab-rank', took_tour: 2, saw_breach: 0.5 } }),
  ];
  for (const text of docs) assert.equal(await conforms(text), true, text);
  // The triples are what the vocabulary says.
  const ds = await parse(docs[1], 'jsonld');
  const quads = [...ds];
  assert.ok(quads.some((q) => q.predicate.value === KEPT_STATE_VOCAB + 'name' && q.object.value === 'earth1_righted'));
  assert.ok(quads.some((q) => q.predicate.value === KEPT_STATE_VOCAB + 'value' && q.object.value === 'true'
    && q.object.datatype?.value === 'http://www.w3.org/2001/XMLSchema#boolean'));
});

test('Factoidal: the shapes refuse what the reader refuses', async () => {
  const good = JSON.parse(writeKeptState({ app: 'goose', names: NAMES, values: { earth1_righted: true } }));
  const bad = [
    { ...good, extra: 'personal data has no place here' },
    { ...good, app: 'Not An Id' },
    { ...good, formatVersion: 'one' },
    { ...good, variable: [{ '@type': 'StoryVariable', name: 'bad name', value: true }] },
    { ...good, variable: [{ '@type': 'StoryVariable', name: 'x', value: 'y'.repeat(201) }] },
    { ...good, variable: [{ '@type': 'StoryVariable', name: 'x' }] },
    { ...good, saved: 'yesterday' },
  ];
  for (const doc of bad) {
    const text = JSON.stringify(doc);
    assert.equal(await conforms(text), false, text);
    assert.equal(readKeptState(text).ok, false, text);
  }
});
