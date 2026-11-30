import { useQuery } from '@tanstack/react-query'
import { Drawer, Space, Tag } from 'antd'
import { Link } from 'react-router'
import { EvidenceValues } from '../tasks/components/EvidenceValues'
import { ReviewInspection } from '../tasks/components/ReviewInspection'
import {
  RequestFailure,
  StatusTag,
  TaskLoading,
} from '../tasks/components/TaskPresentation'
import type { SourceReview, TrackedField } from './api'
import { fieldStatuses, monitoringApi, monitoringQueryKey } from './api'
import { businessFieldTitle, businessFieldType } from './presentation'
import {
  BusinessObjectIdentity,
  BusinessContextBreadcrumb,
  SourceIdentity,
  TechnicalDiagnostics,
} from '../business/Identity'
import { FieldTag } from './StatusTags'

export default function FieldInspector({
  field,
  review,
  onClose,
}: {
  field: TrackedField
  review: Pick<SourceReview, 'id' | 'source' | 'snapshot' | 'selectedCheck'>
  onClose: () => void
}) {
  const checkId = review.selectedCheck?.id
  const fieldType = businessFieldType(field.businessField)
  const recorded = Boolean(checkId && field.status)
  const inspection = useQuery({
    queryKey: [
      ...monitoringQueryKey,
      'field',
      review.id,
      checkId,
      field.selectorUuid,
    ],
    queryFn: () => monitoringApi.field(review.id, checkId!, field.selectorUuid),
    enabled: recorded,
  })
  return (
    <Drawer
      title={businessFieldTitle(field.businessField)}
      width="min(100vw, 850px)"
      open
      onClose={onClose}
      className="task-review-inspector"
    >
      <div className="task-stack">
        <div className="task-value-meta">
          {field.businessField.persistentKey && (
            <span>{field.businessField.persistentKey} ·</span>
          )}

          {fieldType && <span>{fieldType}</span>}
        </div>
        <Space wrap>
          {field.businessObject && (
            <>
              <BusinessObjectIdentity object={field.businessObject} />
              <BusinessContextBreadcrumb object={field.businessObject} />
            </>
          )}
          <FieldTag status={field.status} />
          {field.task && (
            <>
              <Link to={`/tasks/${field.task.id}`}>View related task</Link>
              <StatusTag status={field.task.status} />
              {field.task.workflowStatus === 'superseded' && (
                <Tag>Superseded workflow</Tag>
              )}
              {field.task.originCheckId !== checkId && (
                <Tag>Task started in an earlier check</Tag>
              )}
            </>
          )}
        </Space>
        <SourceIdentity source={review.source} external />
        <TechnicalDiagnostics>
          Field {field.businessField.id} · Slot{' '}
          {field.businessObjectFieldId ?? 'unbound'}
        </TechnicalDiagnostics>
        <EvidenceValues
          review={{
            ...field,
            selector: inspection.data?.selector,
            evaluation: inspection.data?.evaluation,
            evidenceStatus: field.status
              ? fieldStatuses[field.status].evidence
              : null,
            evidenceChanged: field.status === 'FIELD_CHANGED',
          }}
        />
        {recorded &&
          (inspection.isPending ? (
            <TaskLoading />
          ) : (
            inspection.isError && (
              <RequestFailure
                message="Could not load selector diagnostics"
                error={inspection.error}
                retry={() => void inspection.refetch()}
              />
            )
          ))}
        {(!recorded || !inspection.isPending) && (
          <ReviewInspection
            sourceCheckId={checkId}
            review={{
              ...inspection.data,
              source: review.source,
              snapshot: review.snapshot,
              checkId,
              archive: review.selectedCheck?.archive,
            }}
          />
        )}
      </div>
    </Drawer>
  )
}
