import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { business } from '../../api/business'
import type { ValueDisplay } from '../monitoring/display-contracts'
import { semanticText } from './identity'

interface Props {
  fieldId: number
  label: string
  definition: Record<string, unknown>
  value: unknown
  display?: ValueDisplay | null
  onChange: (value: unknown) => void
}

function ReferenceInput({ fieldId, label, value, display, onChange }: Props) {
  const [open, setOpen] = useState(false),
    [search, setSearch] = useState(''),
    [page, setPage] = useState(0)
  const [choice, setChoice] = useState<{ id: number; name: string } | null>(
    null,
  )
  const q = useQuery({
    queryKey: ['field-options', fieldId, search, page],
    enabled: open,
    queryFn: ({ signal }) =>
      business.options(fieldId, search, page * 20, signal),
  })
  const name =
    choice?.id === value
      ? choice?.name
      : display?.target?.id === value
        ? semanticText(display?.label)
        : null
  return (
    <div>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
        {value == null ? 'Select a value' : name || 'Unnamed reference'}
      </button>
      {open && (
        <div>
          <input
            aria-label={'Search ' + label}
            placeholder="Search by name, code or URL"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(0)
            }}
          />
          {q.isPending ? (
            <span>Loading choices…</span>
          ) : q.isError ? (
            <button type="button" onClick={() => void q.refetch()}>
              Could not load choices · Retry
            </button>
          ) : (
            <>
              <ul className="business-paths">
                {q.data.items.map((o) => (
                  <li key={o.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setChoice({
                          id: o.id,
                          name: semanticText(o.name) || 'Unnamed',
                        })
                        onChange(o.id)
                        setOpen(false)
                      }}
                    >
                      {semanticText(o.name) || 'Unnamed'}
                    </button>
                  </li>
                ))}
              </ul>
              {!q.data.items.length && <span>No matching choices</span>}
              <button
                type="button"
                disabled={!page}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </button>
              <button
                type="button"
                disabled={!q.data.more}
                onClick={() => setPage(page + 1)}
              >
                Next
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}

export function FieldInput(props: Props) {
  const { definition: d, value: v, label, onChange, display } = props
  if (d.type === 'reference' || d.type === 'source')
    return <ReferenceInput {...props} />
  if (d.type === 'list') {
    const items = Array.isArray(v) ? v : []
    return (
      <div>
        <ol>
          {items.map((item, i) => (
            <li key={i}>
              <FieldInput
                {...props}
                definition={(d.item || {}) as Record<string, unknown>}
                value={item}
                display={display?.items?.[i]}
                onChange={(next) =>
                  onChange(items.map((x, j) => (i === j ? next : x)))
                }
              />
              <button
                type="button"
                onClick={() => onChange(items.filter((_, j) => i !== j))}
              >
                Remove item
              </button>
            </li>
          ))}
        </ol>
        <button type="button" onClick={() => onChange([...items, null])}>
          Add item
        </button>
      </div>
    )
  }
  if (d.type === 'enum' && Array.isArray(d.enum_values)) {
    const choices = d.enum_values.filter(
      (item): item is number | string =>
        typeof item === 'number' || typeof item === 'string',
    )
    const members =
      d.enum_members && typeof d.enum_members === 'object'
        ? Object.entries(d.enum_members)
        : []
    const selected = choices.findIndex((item) => item === v)
    return (
      <select
        aria-label={label}
        value={selected < 0 ? '' : selected}
        onChange={(event) =>
          onChange(
            event.target.value === ''
              ? null
              : choices[Number(event.target.value)],
          )
        }
      >
        <option value="">{v == null ? 'Not set' : String(v)}</option>
        {choices.map((item, index) => {
          const name = members.find(([, value]) => value === item)?.[0]
          return (
            <option key={index} value={index}>
              {name && name !== String(item) ? name + ' · ' + item : item}
            </option>
          )
        })}
      </select>
    )
  }
  if (d.type === 'boolean')
    return (
      <select
        aria-label={label}
        value={v == null ? '' : String(v)}
        onChange={(e) =>
          onChange(e.target.value === '' ? null : e.target.value === 'true')
        }
      >
        <option value="">Not set</option>
        <option value="true">Yes</option>
        <option value="false">No</option>
      </select>
    )
  if (d.type === 'json')
    return <JsonInput label={label} value={v} onChange={onChange} />
  const numeric = ['integer', 'biginteger', 'float'].includes(String(d.type))
  return (
    <input
      aria-label={label}
      type={numeric ? 'number' : d.type === 'date' ? 'date' : 'text'}
      step={d.type === 'float' ? 'any' : undefined}
      value={v == null ? '' : String(v)}
      onChange={(e) =>
        onChange(
          numeric && e.target.value !== ''
            ? Number(e.target.value)
            : e.target.value,
        )
      }
    />
  )
}

function JsonInput({
  label,
  value,
  onChange,
}: Pick<Props, 'label' | 'value' | 'onChange'>) {
  const [text, setText] = useState(() =>
    value == null ? '' : JSON.stringify(value, null, 2),
  )
  return (
    <textarea
      aria-label={label}
      value={text}
      onChange={(e) => {
        setText(e.target.value)
        try {
          const v = JSON.parse(e.target.value)
          e.target.setCustomValidity('')
          onChange(v)
        } catch {
          e.target.setCustomValidity('Enter a valid JSON value.')
        }
      }}
    />
  )
}
