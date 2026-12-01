import { useQuery } from '@tanstack/react-query'
import {
  Alert,
  Button,
  Card,
  Empty,
  List,
  Space,
  Table,
  Tag,
  Typography,
} from 'antd'
import type { TableColumnsType } from 'antd'
import { ExternalLink, History, RefreshCw } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { positiveId } from '../tasks/api/task-client'
import { websiteUrl } from '../../lib/website-url'
import {
  RequestFailure,
  StatusTag,
  TaskHeader,
  TaskLoading,
  Timestamp,
} from '../tasks/components/TaskPresentation'
import { label } from '../tasks/presentation'
import {
  BusinessFieldLabel,
  BusinessObjectIdentity,
  RelatedObjects,
  SourceIdentity,
} from '../business/Identity'
import { CheckSummary } from '../business/CheckSummary'
import { EvidenceComparison } from '../tasks/components/EvidenceValues'
import { semanticText } from '../business/identity'
import type { SourceReview, TrackedField } from './api'
import { fieldStatuses, monitoringApi, monitoringQueryKey } from './api'
import { CanonicalValue, BusinessValueDisplay } from './CanonicalValue'
import CheckHistory from './CheckHistory'
import { sourceTitle } from './presentation'
import { SnapshotLink } from './SnapshotLink'
import { FieldTag } from './StatusTags'

const FieldInspector = lazy(() => import('./FieldInspector'))
const back = { to: '/monitoring/attention', label: 'Attention' }

function ShortValue({ value, empty }: { value: unknown; empty: string }) {
  if (value == null)
    return <Typography.Text type="secondary">{empty}</Typography.Text>
  return <BusinessValueDisplay raw={value} compact />
}

function TrackedFields({
  review,
  inspect,
}: {
  review: SourceReview
  inspect: (id: string) => void
}) {
  const columns: TableColumnsType<TrackedField> = [
    {
      title: 'Business field',
      width: '29%',
      render: (_, field) => (
        <div>
          <Button
            type="link"
            className="monitoring-field-link"
            onClick={() => inspect(field.selectorUuid)}
          >
            <BusinessFieldLabel field={field.businessField} />
          </Button>
          {field.businessObject && (
            <div>
              <BusinessObjectIdentity object={field.businessObject} />
            </div>
          )}
        </div>
      ),
    },
    {
      title: review.fields.some(
        (field) => field.canonicalValueScope === 'current',
      )
        ? 'Current canonical'
        : 'Canonical',
      width: '23%',
      render: (_, field) => <CanonicalValue context={field} compact />,
    },
    {
      title: 'Observed',
      width: '23%',
      render: (_, field) => (
        <ShortValue
          value={field.currentEvidence}
          empty={field.status ? 'No value extracted' : '—'}
        />
      ),
    },
    {
      title: 'Status',
      render: (_, field) => (
        <Space wrap size={[4, 5]}>
          <FieldTag status={field.status} />
          {field.task?.workflowStatus === 'superseded' ? (
            <Tag>Superseded workflow</Tag>
          ) : (
            field.task?.requiresReview && (
              <Tag color="gold">
                {field.task.originCheckId === review.selectedCheck?.id
                  ? 'Review required'
                  : 'Earlier task open'}
              </Tag>
            )
          )}
          {!field.configured && <Tag>Selector from this capture</Tag>}
        </Space>
      ),
    },
  ]
  return (
    <Card title="Tracked business fields" size="small">
      {review.fields.length === 0 ? (
        <Empty description="No tracked fields" />
      ) : (
        <Table
          dataSource={review.fields}
          rowKey="selectorUuid"
          columns={columns}
          expandable={{
            expandedRowRender: (field) => (
              <EvidenceComparison
                review={{
                  ...field,
                  evidenceStatus: field.status
                    ? fieldStatuses[field.status].evidence
                    : null,
                  evidenceChanged: field.status === 'FIELD_CHANGED',
                }}
              />
            ),
          }}
          size="small"
          tableLayout="fixed"
          scroll={{ x: 680 }}
          pagination={
            review.fields.length > 15
              ? { pageSize: 15, showSizeChanger: false }
              : false
          }
          rowClassName="task-clickable-row"
          onRow={(field) => ({
            onClick: () => inspect(field.selectorUuid),
          })}
        />
      )}
    </Card>
  )
}

export default function SourceReviewPage() {
  const { sourceId } = useParams()
  const id = positiveId(sourceId)
  const [params, setParams] = useSearchParams()
  const checkId = params.get('check')
  const [earlierPage, setEarlierPage] = useState(1)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [inspected, setInspected] = useState<string | null>(null)
  const query = useQuery({
    queryKey: [...monitoringQueryKey, 'source', id, checkId, earlierPage],
    queryFn: ({ signal }) =>
      monitoringApi.source(id!, checkId, (earlierPage - 1) * 20, signal),
    enabled: Boolean(id),
  })
  if (id && query.isPending) return <TaskLoading />
  const review = query.data
  if (!review || !id || query.isError)
    return (
      <div className="task-page">
        <TaskHeader title="Source review" back={back} />
        <RequestFailure
          message={
            id ? 'Could not load this source review' : 'Invalid source ID'
          }
          error={query.error}
          retry={id ? () => void query.refetch() : undefined}
        />
      </div>
    )
  const {
    source,
    latestCheck,
    latestCompletedCheck,
    selectedCheck,
    snapshot,
    earlierTasks,
  } = review
  const url = websiteUrl(source.url)
  const field = review.fields.find((item) => item.selectorUuid === inspected)
  const historical = selectedCheck?.id !== latestCheck?.id
  function selectCheck(value?: string) {
    setInspected(null)
    setHistoryOpen(false)
    setParams(value && value !== latestCheck?.id ? { check: value } : {})
  }

  return (
    <div className="task-page">
      <TaskHeader
        title={sourceTitle(source)}
        back={back}
        subtitle={
          <>
            <span>Source overview</span>
            <Tag>{label(source.state)}</Tag>
          </>
        }
        actions={
          <Space wrap>
            {url && (
              <Button
                href={url}
                rel="noopener noreferrer"
                target="_blank"
                icon={<ExternalLink size={15} />}
              >
                Open original website
              </Button>
            )}
            {snapshot && (
              <SnapshotLink
                sourceId={snapshot.source_id}
                snapshotId={snapshot.id}
                checkId={selectedCheck?.id}
                archive={selectedCheck?.archive}
              />
            )}
            <Button
              icon={<History size={15} />}
              onClick={() => setHistoryOpen(true)}
            >
              Monitoring history
            </Button>
            <Button
              aria-label="Refresh source review"
              icon={<RefreshCw size={15} />}
              loading={query.isFetching}
              onClick={() => void query.refetch()}
            />
          </Space>
        }
      />
      <div className="task-stack">
        <Card title="Associated business objects" size="small">
          <RelatedObjects objects={review.associatedObjects} />
        </Card>
        <Card
          title={
            historical ? 'Selected monitoring check' : 'Latest monitoring check'
          }
          size="small"
        >
          <SourceIdentity source={source} />
          <CheckSummary
            check={selectedCheck}
            actions={
              latestCompletedCheck &&
              latestCompletedCheck.id !== selectedCheck?.id && (
                <Button
                  type="link"
                  onClick={() => selectCheck(latestCompletedCheck.id)}
                >
                  Review last completed check
                </Button>
              )
            }
          />
        </Card>
        {historical && (
          <Alert
            type="info"
            showIcon
            message={
              <>
                Historical check from{' '}
                <Timestamp value={selectedCheck?.checkedAt} />
              </>
            }
            action={
              <Button size="small" onClick={() => selectCheck()}>
                Return to latest check
              </Button>
            }
          />
        )}
        <TrackedFields review={review} inspect={setInspected} />
        {review.checkTasks && (
          <Card size="small" title="Tasks created by this check">
            <List
              dataSource={review.checkTasks.items}
              locale={{ emptyText: 'No tasks were created by this check' }}
              pagination={
                review.checkTasks.total > review.checkTasks.limit
                  ? {
                      current: earlierPage,
                      pageSize: review.checkTasks.limit,
                      total: review.checkTasks.total,
                      onChange: setEarlierPage,
                    }
                  : false
              }
              renderItem={(task) => (
                <List.Item>
                  <Link to={'/tasks/' + task.id}>
                    {semanticText(task.title) || 'Review recorded evidence'} ·{' '}
                    {sourceTitle(source)}
                  </Link>
                  <StatusTag status={task.status} />
                </List.Item>
              )}
            />
          </Card>
        )}
        <Card
          title="Open tasks from earlier checks"
          size="small"
          extra={
            <Link to={`/tasks/history?source=${source.id}`}>
              Workflow history
            </Link>
          }
        >
          <List
            dataSource={earlierTasks.items}
            locale={{ emptyText: 'No open tasks from earlier checks' }}
            pagination={
              earlierTasks.total > earlierTasks.limit
                ? {
                    current: earlierPage,
                    pageSize: earlierTasks.limit,
                    total: earlierTasks.total,
                    onChange: setEarlierPage,
                    showSizeChanger: false,
                  }
                : false
            }
            renderItem={(task) => (
              <List.Item
                actions={[
                  <Link key="open" to={`/tasks/${task.id}`}>
                    View related task
                  </Link>,
                ]}
              >
                <List.Item.Meta
                  title={
                    (semanticText(task.title) || 'Review recorded evidence') +
                    ' · ' +
                    sourceTitle(source)
                  }
                  description={
                    <Space wrap>
                      <Timestamp value={task.checkedAt} />
                      {task.snapshotId && (
                        <Link
                          to={
                            '/monitoring/sources/' +
                            source.id +
                            '?check=' +
                            task.originCheckId
                          }
                        >
                          View the earlier capture
                        </Link>
                      )}
                      <StatusTag status={task.status} />
                    </Space>
                  }
                />
              </List.Item>
            )}
          />
        </Card>
      </div>
      {historyOpen && (
        <CheckHistory
          sourceId={id}
          onSelect={selectCheck}
          onClose={() => setHistoryOpen(false)}
        />
      )}
      {field && (
        <Suspense fallback={<TaskLoading />}>
          <FieldInspector
            key={`${selectedCheck?.id ?? ''}:${field.selectorUuid}`}
            field={field}
            review={review}
            onClose={() => setInspected(null)}
          />
        </Suspense>
      )}
    </div>
  )
}
