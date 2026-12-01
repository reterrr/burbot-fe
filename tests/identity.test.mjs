import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  semanticText,
  objectName,
  objectTitle,
  sourceName,
  fieldTitle,
  definitionName,
  textChange,
  businessObjectRouteId,
} from '../src/features/business/identity.ts'

test('missing names, technical titles and numeric identities never become object names', () => {
  for (const name of [
    '  ',
    'BusinessObject #1611',
    'Workflow #123',
    '00000000-1111-4111-8111-000000000022',
    '1611',
  ]) {
    assert.equal(
      objectTitle({ id: 1611, entityName: 'Geography', name }),
      'Geography · Unnamed',
    )
  }
  assert.equal(semanticText('Task #22'), undefined)
  assert.equal(
    definitionName({ id: 42, name: 'Model #42', key: 'grants' }, 'model'),
    'grants',
  )
  assert.equal(
    fieldTitle({ field_id: 42, label: 'Field #42', key: 'Obszar' }),
    'Obszar',
  )
  assert.equal(sourceName({ id: 22, name: '22' }), 'Unnamed source')
  assert.equal(businessObjectRouteId('9007199254740993'), '9007199254740993')
  assert.equal(businessObjectRouteId('9223372036854775808'), undefined)
  assert.equal(objectName({ id: 2, code: 'R16' }), 'R16')
  assert.equal(objectName({ id: 2, code: '210' }), '210')
  assert.equal(
    sourceName({ id: 53, url: 'https://arleg.eu/projekty/74a/' }),
    'arleg.eu/projekty/74a/',
  )
  assert.equal(sourceName({ id: 53, name: 'Source #53' }), 'Unnamed source')
  assert.equal(
    fieldTitle({ name: 'Field #370', persistentKey: 'Obszar' }),
    'Obszar',
  )
})
test('word changes preserve Unicode, whitespace, insertions, deletions and unchanged text', () => {
  for (const [a, b] of [
    ['Nabór R16\nended', 'Nabór R17\nended'],
    ['', 'now'],
    ['before', ''],
    ['abc', 'abc'],
  ]) {
    const d = textChange(a, b)
    assert.equal(d.prefix + d.removed + d.suffix, a)
    assert.equal(d.prefix + d.added + d.suffix, b)
  }
})
