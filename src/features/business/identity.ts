import type { BusinessDisplayContext } from '../../api/models'

export type Identity = BusinessDisplayContext
export interface SourceRecord {
  id: number
  name?: string | null
  url?: string | null
}

const uuid = /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i
const internalTitle =
  /(?:^|\b)(?:business\s*object|business\s*model|model|object|entity|field|source|snapshot|task|workflow|revision|slot|selector)\s*#\s*\d+\b|^#\d+$/i

export function semanticText(
  value?: string | null,
  id?: number | string | null,
) {
  const clean = value?.trim()
  return clean &&
    clean !== String(id ?? '') &&
    !uuid.test(clean) &&
    !internalTitle.test(clean)
    ? clean
    : undefined
}
export function businessObjectRouteId(text: string | undefined) {
  return text &&
    /^[1-9]\d{0,18}$/.test(text) &&
    BigInt(text) <= 9223372036854775807n
    ? text
    : undefined
}

export function objectName(obj?: Identity | null) {
  return (
    semanticText(obj?.name, obj?.idText || obj?.id) ||
    semanticText(obj?.code) ||
    'Unnamed'
  )
}
export function objectTitle(obj?: Identity | null) {
  return [
    semanticText(obj?.entityName) || 'Business object',
    objectName(obj),
  ].join(' · ')
}
interface DefinitionName {
  id?: number | null
  entity_id?: number
  field_id?: number
  name?: string | null
  label?: string | null
  key?: string | null
  persistentKey?: string | null
}
export function definitionName(
  record: DefinitionName | null | undefined,
  kind: 'model' | 'entity' | 'field',
) {
  const id = record?.field_id ?? record?.entity_id ?? record?.id
  return (
    semanticText(record?.label, id) ||
    semanticText(record?.name, id) ||
    semanticText(record?.key, id) ||
    semanticText(record?.persistentKey, id) ||
    'Unnamed ' + kind
  )
}
export function fieldTitle(field?: DefinitionName | null) {
  return definitionName(field, 'field')
}
export function sourceName(source?: SourceRecord | null) {
  const name = semanticText(source?.name, source?.id)
  if (name) return name
  try {
    const url = new URL(source?.url || '')
    if (['https:', 'http:'].includes(url.protocol))
      return url.host + (url.pathname === '/' ? '' : url.pathname)
  } catch {
    /* A file source may have no URL. */
  }
  return 'Unnamed source'
}

export const evaluationReasons: Record<string, string> = {
  INITIAL_EVIDENCE:
    'This is the first recorded observation for this comparison.',
  CHANGED:
    'The extracted evidence differs from the recorded comparison baseline.',
  UNCHANGED: 'The extracted evidence matches the recorded comparison baseline.',
  MISSING: 'A tracked value was expected and no value was found.',
  AMBIGUOUS: 'The recorded extraction did not identify one unambiguous value.',
  CONFLICT:
    'The recorded evidence contains conflicting results that need review.',
  EXTRACTION_FAILED:
    'The field extraction failed. Inspect the recorded locator results for the failed operation.',
}

export function textChange(before: string, after: string) {
  const split = (s: string) => s.match(/\s+|[^\s]+/gu) || []
  const a = split(before),
    b = split(after)
  let start = 0,
    end = 0
  while (start < a.length && start < b.length && a[start] === b[start]) start++
  while (
    end < Math.min(a.length, b.length) - start &&
    a[a.length - end - 1] === b[b.length - end - 1]
  )
    end++
  return {
    prefix: a.slice(0, start).join(''),
    removed: a.slice(start, a.length - end).join(''),
    added: b.slice(start, b.length - end).join(''),
    suffix: b.slice(b.length - end).join(''),
  }
}
