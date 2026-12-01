import { fieldTitle, semanticText, sourceName } from '../business/identity'
import type { BusinessField } from './display-contracts'

type SourceIdentity = { id: number; url: string | null; name?: string | null }

export function sourceTitle(source: SourceIdentity) {
  return sourceName(source)
}

export function businessFieldTitle(field: BusinessField) {
  return fieldTitle(field)
}

export function businessFieldType(field: BusinessField) {
  const kind = field.kind || field.type
  if (!field.referenceEntity) return kind
  return (
    (kind === 'list' ? 'list of references' : 'reference') +
    ' → ' +
    (semanticText(field.referenceEntity.name) || 'Unnamed entity')
  )
}
