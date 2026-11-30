import { useQuery } from '@tanstack/react-query'
import { Card, Empty, Input, Pagination } from 'antd'
import { Link, useSearchParams } from 'react-router'
import { CheckSummary } from '../business/CheckSummary'
import { SourceIdentity } from '../business/Identity'
import {
  RequestFailure,
  TaskHeader,
  TaskLoading,
} from '../tasks/components/TaskPresentation'
import { readPage } from '../tasks/presentation'
import { monitoringApi, monitoringQueryKey } from './api'
import { SnapshotLink } from './SnapshotLink'

export default function ChecksPage({
  issue,
}: {
  issue: 'all' | 'failed' | 'changed'
}) {
  const [params, set] = useSearchParams(),
    search = params.get('search') || '',
    page = readPage(params.get('page'), 20)
  const query = useQuery({
    queryKey: [...monitoringQueryKey, 'checks', issue, search, page],
    queryFn: ({ signal }) =>
      monitoringApi.checks(issue, search, (page - 1) * 20, signal),
  })
  return (
    <div className="task-page task-stack">
      <TaskHeader
        title={
          {
            all: 'Checks & history',
            failed: 'Failed checks',
            changed: 'Detected changes',
          }[issue]
        }
      />
      <Input.Search
        key={search}
        allowClear
        aria-label="Search checks"
        placeholder="Object, field or source URL"
        defaultValue={search}
        onSearch={(q) => set(q ? { search: q } : {})}
      />
      {query.isPending ? (
        <TaskLoading message="Loading checks…" />
      ) : query.isError ? (
        <RequestFailure
          message="Could not load checks"
          error={query.error}
          retry={() => void query.refetch()}
        />
      ) : (
        <>
          {query.data.items.length === 0 && (
            <Empty description="No matching checks" />
          )}
          {query.data.items.map((c) => (
            <Card
              size="small"
              key={c.id}
              title={<SourceIdentity source={c.source} />}
            >
              <CheckSummary check={c} />
              <Link
                to={'/monitoring/sources/' + c.source.id + '?check=' + c.id}
              >
                Review this check
              </Link>
              {c.snapshotId != null && (
                <SnapshotLink
                  sourceId={c.source.id}
                  snapshotId={c.snapshotId}
                  checkId={c.id}
                  archive={c.archive}
                  small
                />
              )}
            </Card>
          ))}
          <Pagination
            current={page}
            total={query.data.total}
            pageSize={20}
            hideOnSinglePage
            showSizeChanger={false}
            onChange={(p) => set({ search, page: String(p) })}
          />
        </>
      )}
    </div>
  )
}
