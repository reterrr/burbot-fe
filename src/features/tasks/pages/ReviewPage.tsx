import { Alert, Card, Tag } from 'antd'
import { useLocation, useParams } from 'react-router'
import { localReviewEnabled } from '../../../app/studio'
import type {
  EvidenceStatus,
  MonitoringReview,
  TaskDetail,
} from '../api/contracts'
import { positiveId } from '../api/task-client'
import {
  BusinessFieldLabel,
  TechnicalDiagnostics,
} from '../../business/Identity'
import { businessFieldType } from '../../monitoring/presentation'
import { TaskReason } from '../components/TaskReason'
import { EvidenceValues } from '../components/EvidenceValues'
import { ReviewInspection } from '../components/ReviewInspection'
import { TaskActions } from '../components/TaskActions'
import {
  RequestFailure,
  StatusTag,
  TaskHeader,
  TaskLoading,
  TaskReferences,
} from '../components/TaskPresentation'
import { useMonitoringReview, useTask } from '../hooks/task-queries'
import { titleOf } from '../presentation'

const evidenceLabels: Record<EvidenceStatus, { title: string; color: string }> =
  {
    INITIAL_EVIDENCE: { title: 'Initial evidence', color: 'blue' },
    UNCHANGED: { title: 'Unchanged evidence', color: 'default' },
    CHANGED: { title: 'Changed evidence', color: 'gold' },
    MISSING: { title: 'Missing evidence', color: 'orange' },
    AMBIGUOUS: { title: 'Ambiguous evidence', color: 'purple' },
    CONFLICT: { title: 'Conflicting evidence', color: 'red' },
    EXTRACTION_FAILED: { title: 'Extraction failure', color: 'red' },
  }

function EvidenceComparison({
  review,
  task,
}: {
  review: MonitoringReview
  task: TaskDetail
}) {
  const status = review.evidenceStatus && evidenceLabels[review.evidenceStatus]
  return (
    <div className="task-stack" data-testid="evidence-comparison">
      <Card
        title="Evidence comparison"
        size="small"
        extra={status && <Tag color={status.color}>{status.title}</Tag>}
      >
        {review.businessField && (
          <p>
            <BusinessFieldLabel field={review.businessField} /> ·{' '}
            <span>{businessFieldType(review.businessField)}</span>
          </p>
        )}
        <TaskReason task={task} review={review} />
        <TechnicalDiagnostics>
          Task {task.id} · Slot {review.businessObjectFieldId} · Value record{' '}
          {review.canonicalValueId} · Evaluation {review.evaluationId}
        </TechnicalDiagnostics>
      </Card>
      <EvidenceValues review={review} />
      <ReviewInspection review={review} />
    </div>
  )
}

export default function ReviewPage() {
  const { id } = useParams()
  const { state } = useLocation()
  const { query: taskQuery, result: task } = useTask(id)
  const validId = positiveId(id)
  const { query, result: review } = useMonitoringReview(id, Boolean(task))

  if (taskQuery.isLoading) return <TaskLoading />
  if (!task || taskQuery.isError)
    return (
      <div className="task-page">
        <TaskHeader
          title="Evidence review"
          back={{ to: '/tasks', label: 'Task inbox' }}
        />
        <RequestFailure
          message={validId ? 'Could not load this task' : 'Invalid task ID'}
          error={taskQuery.error}
          retry={validId ? () => void taskQuery.refetch() : undefined}
        />
      </div>
    )

  return (
    <div className="task-page">
      <TaskHeader
        title="Evidence review"
        back={{ to: `/tasks/${task.id}`, label: titleOf(task), state }}
        subtitle={
          <>
            <span>{titleOf(task)}</span>
            <StatusTag status={task.status} />
          </>
        }
        actions={<TaskActions task={task} />}
      />
      <div className="task-detail-grid">
        <div className="task-stack">
          {!localReviewEnabled && (
            <Alert
              type="info"
              showIcon
              message="Evidence review needs a local operator token"
              description={
                <>
                  Set <code>MONITORING_ADMIN_TOKEN</code> in the Vite server
                  environment and restart the local Studio.
                </>
              }
            />
          )}
          {localReviewEnabled &&
            (query.isLoading ? (
              <TaskLoading />
            ) : query.error?.statusCode === 404 ? (
              <Alert
                type="info"
                showIcon
                message="No field-level evidence comparison is available for this task"
              />
            ) : query.error ? (
              <RequestFailure
                message={
                  query.error.statusCode === 401 ||
                  query.error.statusCode === 403
                    ? 'FastAPI rejected the local operator token'
                    : 'Could not load monitoring evidence'
                }
                error={query.error}
                retry={() => void query.refetch()}
              />
            ) : (
              review && <EvidenceComparison review={review} task={task} />
            ))}
        </div>
        <TaskReferences
          references={task.references}
          review={review}
          display={task.display}
        />
      </div>
    </div>
  )
}
