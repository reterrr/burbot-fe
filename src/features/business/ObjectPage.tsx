import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Card, Pagination } from 'antd'
import { useParams } from 'react-router'
import { business } from '../../api/business'
import { BusinessValueDisplay } from '../monitoring/CanonicalValue'
import {
  RequestFailure,
  TaskHeader,
  TaskLoading,
  Timestamp,
} from '../tasks/components/TaskPresentation'
import { BusinessContextBreadcrumb, TechnicalDiagnostics } from './Identity'
import { businessObjectRouteId, objectTitle, fieldTitle } from './identity'

export default function ObjectPage() {
  const id = businessObjectRouteId(useParams().objectId)
  return id ? (
    <ObjectDetails key={id} id={id} />
  ) : (
    <p>Invalid business object link.</p>
  )
}
function ObjectDetails({ id }: { id: string }) {
  const q = useQuery({
    queryKey: ['business-object', id],
    enabled: Boolean(id),
    queryFn: ({ signal }) => business.object(id, signal),
  })
  const [page, setPage] = useState(1)
  const paths = useQuery({
    queryKey: ['object-paths', id, page],
    enabled: Boolean(id) && page > 1,
    queryFn: ({ signal }) =>
      business.relationships(id, (page - 1) * 12, signal),
  })
  if (q.isPending) return <TaskLoading message="Loading business object…" />
  if (q.isError)
    return (
      <RequestFailure
        message="Could not load business object"
        error={q.error}
        retry={() => void q.refetch()}
      />
    )
  const obj = q.data
  return (
    <div className="task-page task-stack">
      <TaskHeader
        title={objectTitle(obj.display)}
        back={{ to: '/objects', label: 'Business objects' }}
      />
      {obj.display && (
        <Card title="Business relationships" size="small">
          {page === 1 ? (
            <BusinessContextBreadcrumb object={obj.display} paged />
          ) : paths.isPending ? (
            <TaskLoading message="Loading relationships…" />
          ) : paths.isError ? (
            <RequestFailure
              message="Could not load relationships"
              error={paths.error}
              retry={() => void paths.refetch()}
            />
          ) : (
            <BusinessContextBreadcrumb object={paths.data} paged />
          )}
          <Pagination
            current={page}
            pageSize={12}
            total={paths.data?.pathTotal ?? obj.display.pathTotal}
            hideOnSinglePage
            showSizeChanger={false}
            onChange={setPage}
          />
        </Card>
      )}
      <Card title="Business fields" size="small">
        <dl className="business-facts">
          {obj.fields
            .filter((f) => f.fieldLabel?.toLowerCase() !== 'id')
            .map((f) => (
              <div key={f.object_field_id}>
                <dt>
                  {fieldTitle({
                    id: f.business_entity_field_id,
                    label: f.fieldLabel,
                  })}
                </dt>
                <dd>
                  {f.value_id == null ? (
                    'No canonical value'
                  ) : (
                    <BusinessValueDisplay raw={f.value} display={f.display} />
                  )}
                </dd>
              </div>
            ))}
        </dl>
      </Card>
      <div>
        Created · <Timestamp value={obj.created_at} />
      </div>
      <TechnicalDiagnostics>
        Object {obj.id} · Entity {obj.business_entity_id}
      </TechnicalDiagnostics>
    </div>
  )
}
