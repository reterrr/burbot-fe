import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { websiteUrl } from '../../lib/website-url'
import {
  fieldTitle,
  objectName,
  objectTitle,
  semanticText,
  sourceName,
} from './identity'
import type { Identity, SourceRecord } from './identity'

export function BusinessObjectIdentity({
  object,
  link = true,
}: {
  object: Identity
  link?: boolean
}) {
  const title = objectTitle(object)
  return (
    <>
      {link ? (
        <Link to={'/objects/' + (object.idText || object.id)}>{title}</Link>
      ) : (
        title
      )}
      {semanticText(object.code) && objectName(object) !== object.code && (
        <small> · {object.code}</small>
      )}
    </>
  )
}

export function BusinessContextBreadcrumb({
  object,
  paged = false,
}: {
  object: Identity
  paged?: boolean
}) {
  const paths = object.paths || []
  if (!paths.length)
    return (
      <small>
        {object.pathTotal
          ? 'No relationships on this page'
          : 'Business relationship not configured'}
      </small>
    )
  const pathKey = (steps: NonNullable<Identity['paths']>[number]['steps']) =>
    JSON.stringify(steps.map((s) => [s.id, s.relationLabel, s.direction]))
  const prefixes = new Set(
    paths
      .filter((p) => p.steps.length > 1)
      .map((p) => pathKey(p.steps.slice(0, -1))),
  )
  return (
    <>
      <ul className="business-paths">
        {paths.map((p) => {
          const key = pathKey(p.steps)
          if (prefixes.has(key)) return null
          const incoming = p.direction === 'incoming'
          const nodes = [object, ...p.steps]
          const links = p.steps.map((s) => ({
            label: s.relationLabel,
            arrow: !incoming && s.direction === 'incoming' ? '←' : '→',
          }))
          if (incoming) {
            nodes.reverse()
            links.reverse()
          }
          return (
            <li key={key}>
              {nodes.map((node, i) => (
                <span key={node.id}>
                  {i > 0 && (
                    <small>
                      {' '}
                      {links[i - 1].arrow} {links[i - 1].label}{' '}
                      {links[i - 1].arrow}{' '}
                    </small>
                  )}
                  <BusinessObjectIdentity object={node} />
                </span>
              ))}
            </li>
          )
        })}
      </ul>
      {!paged && (object.pathTotal || 0) > paths.length && (
        <Link to={'/objects/' + (object.idText || object.id)}>
          View all {object.pathTotal} relationship paths
        </Link>
      )}
    </>
  )
}

export function RelatedObjects({ objects }: { objects?: Identity[] | null }) {
  if (!objects?.length) return <span>No associated business object</span>
  return (
    <ul className="business-paths">
      {objects.map((obj) => (
        <li key={obj.id}>
          <BusinessObjectIdentity object={obj} />
          <div>
            <BusinessContextBreadcrumb object={obj} />
          </div>
        </li>
      ))}
    </ul>
  )
}
export function BusinessFieldLabel({
  field,
}: {
  field: Parameters<typeof fieldTitle>[0]
}) {
  return <>{fieldTitle(field)}</>
}
export function SourceIdentity({
  source,
  external = false,
}: {
  source?: SourceRecord | null
  external?: boolean
}) {
  const url = websiteUrl(source?.url)
  return (
    <span>
      {sourceName(source)}
      {url && (
        <small className="business-url">
          {external ? (
            <a href={url} target="_blank" rel="noopener noreferrer">
              {url}
            </a>
          ) : (
            url
          )}
        </small>
      )}
    </span>
  )
}
export function TechnicalDiagnostics({ children }: { children: ReactNode }) {
  return (
    <details className="business-diagnostics">
      <summary>Technical diagnostics</summary>
      {children}
    </details>
  )
}
