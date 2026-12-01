import type { ReactNode } from 'react'
import type { Check } from '../monitoring/api'
import { Timestamp } from '../tasks/components/TaskPresentation'

export function FailureExplanation({
  check,
  actions,
}: {
  check: Check
  actions?: ReactNode
}) {
  if (check.status !== 'failed') return null
  const d = check.failure
  return (
    <section className="business-failure" aria-label="Monitoring failure">
      <strong>Monitoring check failed</strong>
      <p>
        {!d?.exactCauseAvailable && 'Exact cause not available. '}
        {d?.explanation ||
          'The check failed, but the backend did not record sufficient diagnostics to identify the failed step.'}
      </p>
      <dl className="business-facts">
        <div>
          <dt>Category</dt>
          <dd>{d?.category || 'Monitoring failure'}</dd>
        </div>
        {d?.code && (
          <div>
            <dt>Recorded error code</dt>
            <dd>{d.code}</dd>
          </div>
        )}
        {d?.step && (
          <div>
            <dt>Failed step</dt>
            <dd>{d.step}</dd>
          </div>
        )}
        {d?.lastSuccessfulStep && (
          <div>
            <dt>Last successful step</dt>
            <dd>{d.lastSuccessfulStep}</dd>
          </div>
        )}
        {d?.attempts != null && (
          <div>
            <dt>Worker attempts</dt>
            <dd>{d.attempts}</dd>
          </div>
        )}
        {d?.processingAttempts ? (
          <div>
            <dt>Processing attempts</dt>
            <dd>{d.processingAttempts}</dd>
          </div>
        ) : null}
      </dl>
      {d?.action && <p>{d.action}</p>}
      {actions}
    </section>
  )
}

export function CheckSummary({
  check,
  actions,
}: {
  check?: Check | null
  actions?: ReactNode
}) {
  if (!check) return <span>No monitoring check recorded</span>
  const change = (kind: string) =>
    !check.changeStatus
      ? 'Not recorded'
      : check.changeStatus === 'INITIAL_FETCH'
        ? 'Initial observation'
        : check.changeStatus.includes(kind)
          ? 'Changed'
          : 'Unchanged'
  const archive = check.archive
  return (
    <div className="business-check">
      <dl className="business-facts">
        <div>
          <dt>Last checked</dt>
          <dd>
            <Timestamp value={check.checkedAt} />
          </dd>
        </div>
        <div>
          <dt>Execution</dt>
          <dd>{check.status === 'failed' ? 'Failed' : 'Completed'}</dd>
        </div>
        <div>
          <dt>Content</dt>
          <dd>{change('CONTENT')}</dd>
        </div>
        <div>
          <dt>Structure</dt>
          <dd>{change('STRUCTURE')}</dd>
        </div>
        <div>
          <dt>Snapshot</dt>
          <dd>
            {check.snapshotId != null ? 'Available' : 'No recorded snapshot'}
          </dd>
        </div>
        <div>
          <dt>Archive</dt>
          <dd>
            {!archive
              ? 'Not recorded'
              : archive.status === 'minimal'
                ? 'Minimal'
                : archive.status === 'stored'
                  ? 'Full archive'
                  : archive.status === 'partial'
                    ? 'Incomplete archive'
                    : 'Archive failed'}
            {archive?.missing != null &&
              archive.missing > 0 &&
              ' · ' + archive.missing + ' missing resources'}
          </dd>
        </div>
      </dl>
      <FailureExplanation check={check} actions={actions} />
      {check.fieldEvaluationCount === 0 && (
        <p>No field evaluation was completed during this check.</p>
      )}
      {check.status === 'failed' && check.fieldEvaluationCount == null && (
        <p>Field evaluation coverage was not recorded.</p>
      )}
    </div>
  )
}
