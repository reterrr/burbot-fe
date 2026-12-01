import type { Identity } from '../business/identity'

// Older monitoring responses reported the reference name's time basis as a flag.
export type ValueDisplay = import('../../api/models').BusinessValueDisplay & {
  labelIsCurrent?: boolean
}

export interface BusinessField {
  id: number
  name: string | null
  persistentKey?: string | null
  kind?: string | null
  type?: string | null
  referenceEntity?: { id: number; name: string | null } | null
}

export interface BusinessValueContext {
  businessField?: BusinessField | null
  extractionIssues?: import('../tasks/api/review-contracts').ExtractionErrorCode[]
  normalizedEvidence?: string | (string | null)[] | null
  businessObject?: Identity | null
  businessObjectFieldId: number | null
  canonicalValueId: number | null
  canonicalValue: unknown
  canonicalValueScope?: 'current' | 'as_of'
  canonicalDisplay?: ValueDisplay | null
}
