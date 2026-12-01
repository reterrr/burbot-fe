import type { Task, MonitoringReview } from '../api/contracts'
import { Link } from 'react-router'
import { RelatedObjects, SourceIdentity } from '../../business/Identity'
import { evaluationReasons, fieldTitle } from '../../business/identity'
import { label } from '../presentation'
import { localReviewEnabled } from '../../../app/studio'

export function TaskReason({
  task,
  review,
}: {
  task: Task
  review?: MonitoringReview | null
}) {
  const d = task.display
  const status =
    review?.evidenceStatus ||
    (typeof task.metadata_json?.evidenceStatus === 'string'
      ? task.metadata_json.evidenceStatus
      : null)
  const source = d?.source || review?.source
  const check =
    review?.checkId ||
    (typeof task.metadata_json?.monitoringJobId === 'string'
      ? task.metadata_json.monitoringJobId
      : null)
  const objects =
    d?.objects || (review?.businessObject ? [review.businessObject] : [])
  const fields = d?.fields?.length
    ? d.fields
    : review?.businessField
      ? [review.businessField]
      : []
  return (
    <section className="task-stack" aria-label="Decision and business context">
      <strong>
        {(status && evaluationReasons[status]) ||
          (task.reason ? label(task.reason) : 'Reason not recorded')}
      </strong>
      <RelatedObjects objects={objects} />
      {fields.length > 0 && (
        <p>Business fields · {fields.map(fieldTitle).join(', ')}</p>
      )}
      {source && <SourceIdentity source={source} external />}
      {check && source && localReviewEnabled && (
        <Link
          to={
            '/monitoring/sources/' +
            source.id +
            '?check=' +
            encodeURIComponent(check)
          }
        >
          View the monitoring check that created this task
        </Link>
      )}
      <dl className="business-facts">
        <div>
          <dt>Task status</dt>
          <dd>{label(task.status)}</dd>
        </div>
        <div>
          <dt>Workflow status</dt>
          <dd>
            {d?.workflowStatus ? label(d.workflowStatus) : 'Not recorded'}
          </dd>
        </div>
        <div>
          <dt>Evidence review</dt>
          <dd>
            {review
              ? review.requiresReview
                ? 'Requires review'
                : 'Review closed'
              : status
                ? label(status)
                : 'No review result recorded'}
          </dd>
        </div>
        <div>
          <dt>Canonical update</dt>
          <dd>Task status actions do not write business field values.</dd>
        </div>
      </dl>
      {(task.status === 'pending' || task.status === 'in_progress') && (
        <p>
          {status
            ? 'Compare the recorded evidence with the business field, then mark the review outcome.'
            : 'Review the task reason and available references, then record the outcome.'}
        </p>
      )}
    </section>
  )
}
