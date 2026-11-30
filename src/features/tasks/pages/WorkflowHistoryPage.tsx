import { useQuery } from '@tanstack/react-query'
import { Button, Card, Drawer, Empty, Input, Pagination } from 'antd'
import { Link, useLocation, useSearchParams } from 'react-router'
import { localReviewEnabled } from '../../../app/studio'
import { SourceIdentity } from '../../business/Identity'
import { sourceName } from '../../business/identity'
import { monitoringApi, type Check } from '../../monitoring/api'
import { CheckSummary } from '../../business/CheckSummary'
import { SnapshotLink } from '../../monitoring/SnapshotLink'
import { taskClient, positiveId } from '../api/task-client'
import type { Workflow } from '../api/contracts'
import {
  RequestFailure,
  StatusTag,
  TaskHeader,
  TaskLoading,
  Timestamp,
} from '../components/TaskPresentation'
import { readPage, titleOf } from '../presentation'

function useWorkflowChecks(ids: number[]) {
  return useQuery({
    queryKey: ['workflow-history', 'checks', ids],
    enabled: localReviewEnabled && ids.length > 0,
    queryFn: ({ signal }) => monitoringApi.workflowChecks(ids, signal),
  })
}
function WorkflowSummary({
  workflow: w,
  check,
}: {
  workflow: Workflow
  check?: Check | null
}) {
  return (
    <div className="task-stack">
      <SourceIdentity source={w.display?.source} />
      <div>
        Workflow status · <StatusTag status={w.status} />
      </div>
      <div>
        Started · <Timestamp value={w.created_at} />
      </div>
      {w.completed_at && (
        <div>
          Completed · <Timestamp value={w.completed_at} />
        </div>
      )}
      {w.superseded_at && (
        <div>
          Superseded · <Timestamp value={w.superseded_at} />
        </div>
      )}
      {check && (
        <section>
          <strong>Latest monitoring check for this snapshot</strong>
          <CheckSummary check={check} />
          <Link
            to={'/monitoring/sources/' + w.source_id + '?check=' + check.id}
          >
            View recorded check
          </Link>
        </section>
      )}
      {check === null && (
        <small>No monitoring check recorded for this snapshot</small>
      )}
      {w.display?.snapshotAt && (
        <div>
          Snapshot captured · <Timestamp value={w.display.snapshotAt} />
        </div>
      )}
      {localReviewEnabled && w.source_snapshot_id && (
        <SnapshotLink
          sourceId={w.source_id}
          snapshotId={w.source_snapshot_id}
          checkId={check?.id}
          archive={check?.archive}
          small
        />
      )}
    </div>
  )
}

function WorkflowContents({
  id,
  page,
  select,
  setPage,
}: {
  id: string
  page: number
  select: (id: number) => void
  setPage: (n: number) => void
}) {
  const { search } = useLocation()
  const workflow = useQuery({
    queryKey: ['workflow-history', 'detail', id],
    queryFn: ({ signal }) => taskClient.workflow(id, signal),
  })
  const tasks = useQuery({
    queryKey: ['workflow-history', 'tasks', id, page],
    queryFn: ({ signal }) =>
      taskClient.workflowTasks(
        id,
        { offset: (page - 1) * 20, limit: 20 },
        signal,
      ),
  })
  const checks = useWorkflowChecks([Number(id)])
  if (workflow.isPending) return <TaskLoading />
  if (workflow.isError)
    return (
      <RequestFailure
        message="Could not load workflow"
        error={workflow.error}
        retry={() => void workflow.refetch()}
      />
    )
  return (
    <div className="task-stack">
      <WorkflowSummary
        workflow={workflow.data}
        check={checks.data ? checks.data[id] || null : undefined}
      />
      {checks.isError && (
        <RequestFailure
          message="Could not load check for this snapshot"
          error={checks.error}
          retry={() => void checks.refetch()}
        />
      )}
      {workflow.data.previous_workflow_id != null && (
        <Button onClick={() => select(workflow.data.previous_workflow_id!)}>
          View previous workflow
        </Button>
      )}
      <section aria-label="Workflow tasks">
        <h2>Workflow tasks</h2>
        {tasks.isPending ? (
          <TaskLoading />
        ) : tasks.isError ? (
          <RequestFailure
            message="Could not load workflow tasks"
            error={tasks.error}
            retry={() => void tasks.refetch()}
          />
        ) : (
          <>
            {tasks.data.items.length === 0 && (
              <Empty description="No tasks in this workflow" />
            )}
            {tasks.data.items.map((t) => (
              <p key={t.id}>
                <Link to={'/tasks/' + t.id} state={{ workflowSearch: search }}>
                  {titleOf(t)}
                </Link>{' '}
                · <StatusTag status={t.status} />
              </p>
            ))}
            <Pagination
              current={page}
              total={tasks.data.total}
              pageSize={20}
              hideOnSinglePage
              showSizeChanger={false}
              onChange={setPage}
            />
          </>
        )}
      </section>
    </div>
  )
}

export default function WorkflowHistoryPage() {
  const [params, setParams] = useSearchParams(),
    source = positiveId(params.get('source')),
    selected = positiveId(params.get('workflow'))
  const search = params.get('search') || '',
    page = readPage(params.get('page'), 20),
    tasksPage = readPage(params.get('tasksPage'), 20)
  const query = useQuery({
    queryKey: ['workflow-history', 'list', source, search, page],
    queryFn: ({ signal }) =>
      taskClient.browseWorkflows(
        source,
        search,
        { offset: (page - 1) * 20, limit: 20 },
        signal,
      ),
  })
  const checks = useWorkflowChecks(query.data?.items.map((w) => w.id) || [])
  function change(values: Record<string, string | number | null>) {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(values)) {
      if (value == null) next.delete(key)
      else next.set(key, String(value))
    }
    setParams(next)
  }
  const select = (id: number | null) =>
    change({ workflow: id, tasksPage: null })
  return (
    <div className="task-page task-stack">
      <TaskHeader title="Workflow history" />
      <Input.Search
        allowClear
        key={search}
        aria-label="Search workflows"
        placeholder="Search by source or business context"
        defaultValue={search}
        onSearch={(q) =>
          change({ search: q || null, source: null, page: null })
        }
      />
      {checks.isError && (
        <RequestFailure
          message="Could not load checks for these snapshots"
          error={checks.error}
          retry={() => void checks.refetch()}
        />
      )}
      {source && (
        <Button onClick={() => change({ source: null, page: null })}>
          Show all sources
        </Button>
      )}
      {query.isPending ? (
        <TaskLoading />
      ) : query.isError ? (
        <RequestFailure
          message="Could not load workflow history"
          error={query.error}
          retry={() => void query.refetch()}
        />
      ) : (
        <>
          {query.data.items.length === 0 && (
            <Empty description="No workflows match this view" />
          )}
          {query.data.items.map((w) => (
            <Card
              size="small"
              key={w.id}
              title={
                <Button type="link" onClick={() => select(w.id)}>
                  Source workflow · {sourceName(w.display?.source)} ·{' '}
                  <Timestamp value={w.created_at} />
                </Button>
              }
            >
              <WorkflowSummary
                workflow={w}
                check={checks.data ? checks.data[w.id] || null : undefined}
              />
            </Card>
          ))}
          <Pagination
            current={page}
            total={query.data.total}
            pageSize={20}
            hideOnSinglePage
            showSizeChanger={false}
            onChange={(p) => change({ page: p })}
          />
        </>
      )}
      <Drawer
        title="Workflow details"
        width="min(100vw, 720px)"
        open={Boolean(selected)}
        onClose={() => select(null)}
      >
        {selected && (
          <WorkflowContents
            id={selected}
            page={tasksPage}
            select={select}
            setPage={(p) => change({ tasksPage: p })}
          />
        )}
      </Drawer>
    </div>
  )
}
