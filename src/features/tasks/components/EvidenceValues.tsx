import { Alert, Card, Tag, Typography } from 'antd'
import { evaluationReasons, textChange } from '../../business/identity'
import { BusinessValueDisplay } from '../../monitoring/CanonicalValue'
import { ArrowRight } from 'lucide-react'
import { CanonicalValue } from '../../monitoring/CanonicalValue'
import type { MonitoringReview } from '../api/contracts'
import type { LocatorResult } from '../api/review-contracts'
import { extractionReasons, locatorLabels, locatorValue } from '../presentation'
import { ExecutionStatus } from './SelectorRecipes'

type Values = Pick<
  MonitoringReview,
  | 'canonicalValue'
  | 'normalizedEvidence'
  | 'extractionIssues'
  | 'canonicalValueId'
  | 'canonicalValueScope'
  | 'canonicalDisplay'
  | 'previousEvidence'
  | 'previousObservationId'
  | 'currentEvidence'
  | 'observationId'
  | 'evidenceChanged'
  | 'evidenceStatus'
  | 'selector'
  | 'evaluation'
>

function EvidenceText({
  value,
  empty,
}: {
  value: MonitoringReview['currentEvidence']
  empty: string
}) {
  if (value == null || (Array.isArray(value) && value.length === 0))
    return <Typography.Text type="secondary">{empty}</Typography.Text>
  return <BusinessValueDisplay raw={value} />
}

function ObservedCandidates({
  evaluation,
  selector,
}: Pick<Values, 'evaluation' | 'selector'>) {
  if (!evaluation) return null
  const results = evaluation.result.recipeResults.flatMap((recipe) =>
    recipe.partResults.flatMap((part) => part.locatorResults),
  )
  const candidates = results.filter(
    (
      result,
    ): result is LocatorResult & {
      candidate: NonNullable<LocatorResult['candidate']>
    } =>
      result.status === 'error' &&
      result.matchCount === 1 &&
      result.candidate?.source === 'matched_element_text' &&
      result.candidate.verified === false,
  )
  if (candidates.length === 0) return null
  const locators = new Map(
    selector?.version.recipes.flatMap((recipe) =>
      recipe.parts.flatMap((part) =>
        part.locators.map((locator) => [locator.uuid, locator] as const),
      ),
    ),
  )
  return (
    <Card
      role="region"
      aria-label="Observed candidates"
      title={<h2 className="task-review-heading">Observed candidates</h2>}
      size="small"
      extra={<Tag color="gold">Unverified</Tag>}
    >
      <div className="task-stack">
        {candidates.map((result) => {
          const locator = locators.get(result.locatorUuid)
          const expression = locator && locatorValue(locator)
          return (
            <div key={result.locatorUuid} className="task-locator">
              <div className="task-inspector-row">
                <Typography.Text strong>
                  {locator ? locatorLabels[locator.kind] : 'Locator'}
                </Typography.Text>
                <Typography.Text code>
                  {typeof expression === 'string'
                    ? expression
                    : 'Recorded locator'}
                </Typography.Text>
              </div>
              <Typography.Text type="secondary">
                Target located · 1 match
              </Typography.Text>
              {result.extractionError && (
                <Typography.Text>
                  {extractionReasons[result.extractionError]}
                </Typography.Text>
              )}
              <div className="task-evidence-text">
                {result.candidate.rawText}
              </div>
            </div>
          )
        })}
      </div>
    </Card>
  )
}

function compareCanonicalEvidence({
  canonicalValue: canonical,
  canonicalDisplay: display,
  currentEvidence: evidence,
}: Values) {
  if (canonical == null)
    return 'No canonical value is available for comparison.'
  if (display?.kind === 'reference' || display?.itemKind === 'reference') {
    const targets =
      display.kind === 'reference' ? [display] : (display.items ?? [])
    if (targets.some((item) => !item.resolved))
      return 'Referenced business object could not be resolved.'
    if (targets.length > 0)
      return evidence == null
        ? 'Reference target resolved.'
        : 'Reference target resolved. Evidence requires semantic validation.'
    return 'Extracted text cannot be directly compared with this field type.'
  }
  if (evidence == null) return 'No extracted text is available for comparison.'
  const comparable =
    ((display?.kind === 'string' || display?.kind === 'text') &&
      typeof canonical === 'string' &&
      typeof evidence === 'string') ||
    (display?.kind === 'list' &&
      (display.itemKind === 'string' || display.itemKind === 'text') &&
      Array.isArray(canonical) &&
      canonical.every((item) => typeof item === 'string') &&
      Array.isArray(evidence))
  if (!comparable)
    return 'Extracted text cannot be directly compared with this field type.'
  return (
    typeof canonical === 'string'
      ? canonical === evidence
      : Array.isArray(canonical) &&
        Array.isArray(evidence) &&
        canonical.length === evidence.length &&
        canonical.every((item, i) => item === evidence[i])
  )
    ? 'Recorded evidence matches the canonical value.'
    : 'Recorded evidence differs from the canonical value.'
}

function Difference({ before, after }: { before: string; after: string }) {
  const change = textChange(before, after)
  return (
    <details>
      <summary>Show changes in extracted text</summary>
      <div className="task-evidence-text">
        {change.prefix}
        <del>{change.removed}</del> <ins>{change.added}</ins>
        {change.suffix}
      </div>
    </details>
  )
}

export function EvidenceComparison({ review }: { review: Values }) {
  const initial = review.evidenceStatus === 'INITIAL_EVIDENCE'
  const reference =
    review.canonicalDisplay?.kind === 'reference' ||
    review.canonicalDisplay?.itemKind === 'reference'
  return (
    <>
      <Card
        title={
          review.canonicalValueScope === 'current'
            ? 'Current canonical value'
            : 'Canonical value'
        }
        size="small"
      >
        <CanonicalValue context={review} />
      </Card>
      <div
        className={`task-evidence-grid${review.evidenceChanged ? ' is-changed' : ''}`}
      >
        <Card
          role="region"
          aria-label="Previous evidence"
          title="Previous observation"
          size="small"
        >
          <EvidenceText
            value={review.previousEvidence}
            empty="No previous observation"
          />
        </Card>
        <ArrowRight size={17} aria-hidden className="task-evidence-arrow" />
        <Card
          role="region"
          aria-label="Current evidence"
          title="Current observation · raw extracted value"
          size="small"
          extra={
            review.evaluation ? (
              review.evaluation.result.status === 'error' ? (
                <Tag color="red">Extraction failed</Tag>
              ) : (
                <ExecutionStatus status={review.evaluation.result.status} />
              )
            ) : undefined
          }
        >
          <EvidenceText
            value={review.currentEvidence}
            empty="No validated observation"
          />
        </Card>
      </div>
      {review.normalizedEvidence != null && (
        <Card size="small" title="Normalized value">
          <BusinessValueDisplay raw={review.normalizedEvidence} />
        </Card>
      )}
      {review.extractionIssues?.map((code) => (
        <p key={code}>{extractionReasons[code]}</p>
      ))}
      {review.evidenceStatus && (
        <p>{evaluationReasons[review.evidenceStatus]}</p>
      )}
      {typeof review.previousEvidence === 'string' &&
        typeof review.currentEvidence === 'string' &&
        review.previousEvidence !== review.currentEvidence && (
          <Difference
            before={review.previousEvidence}
            after={review.currentEvidence}
          />
        )}
      <ObservedCandidates
        evaluation={review.evaluation}
        selector={review.selector}
      />
      {(initial || reference || review.currentEvidence != null) && (
        <Alert
          type="info"
          showIcon
          message={
            initial
              ? 'First observation — no previous baseline'
              : 'Canonical comparison'
          }
          description={compareCanonicalEvidence(review)}
        />
      )}
    </>
  )
}

export { EvidenceComparison as EvidenceValues }
