import { useState } from 'react'
import { Pencil, Check, X } from 'lucide-react'
import SourceBadge from './SourceBadge'
import { useStore } from '@/state/store'
import { cn } from '@/lib/utils'

function FieldRow({ label, field, section, fieldKey, editable }) {
  const { editField } = useStore()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(field.value)

  const save = () => {
    if (draft.trim() && draft !== field.value) editField(section, fieldKey, draft.trim())
    setEditing(false)
  }

  return (
    <div className="group flex items-start gap-3 py-3.5">
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-ink-muted">{label}</p>
        {editing ? (
          <div className="mt-1.5 flex items-center gap-2">
            <input
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') save()
                if (e.key === 'Escape') setEditing(false)
              }}
              className="field-input h-10 text-sm"
              aria-label={label}
            />
            <button type="button" onClick={save} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-ink text-white" aria-label="Save">
              <Check className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => setEditing(false)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200" aria-label="Cancel">
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <p className="mt-0.5 break-words text-[15px] font-medium text-ink">{field.value}</p>
        )}
      </div>
      {!editing && (
        <div className="flex shrink-0 flex-col items-end gap-1.5 pt-0.5">
          <SourceBadge source={field.source} via={field.via} />
          <span className="hidden text-[11px] text-ink-muted sm:block">{field.via}</span>
          {editable && (
            <button
              type="button"
              onClick={() => {
                setDraft(field.value)
                setEditing(true)
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
            >
              <Pencil className="h-3 w-3" /> Edit
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export default function FieldList({ fields, labels, section, keys, editable = true, className }) {
  const list = keys || Object.keys(labels)
  return (
    <div className={cn('divide-y divide-slate-100', className)}>
      {list.map((k) => (fields[k] ? <FieldRow key={k} label={labels[k]} field={fields[k]} section={section} fieldKey={k} editable={editable} /> : null))}
    </div>
  )
}
