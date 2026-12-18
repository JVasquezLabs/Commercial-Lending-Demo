import { useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FileText, FileSpreadsheet, Upload, FolderOpen, CheckCircle2, AlertTriangle, XCircle, Sparkles, CircleSlash, ScanText } from 'lucide-react'
import { Screen, ScreenHeader, Actions, PrimaryButton, SecondaryButton, Card } from '@/components/app/Screen'
import DemoHint from '@/components/app/DemoHint'
import Processing from '@/components/app/Processing'
import SourceBadge from '@/components/app/SourceBadge'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { useStore } from '@/state/store'
import { DOC_TYPES } from '@/engine/requirements'
import { money, pct } from '@/lib/format'
import { cn } from '@/lib/utils'

const fmt = (f) => (f.format === 'money' ? money(f.value) : f.value)

export default function Documents() {
  const { state, scenario, requirements, firstName, patch, next } = useStore()
  const [libraryFor, setLibraryFor] = useState(null)
  const [processing, setProcessing] = useState(null) // { reqId, sampleId, fromDevice }
  const { required, waived, shortCircuit } = requirements

  const docOf = (reqId) => state.docs[reqId]
  const sampleOf = (id) => scenario.documents.find((d) => d.id === id)
  const unresolved = required.flatMap((r) => {
    const d = docOf(r.id)
    if (d?.status !== 'accepted') return [r.id]
    return sampleOf(d.sampleId).discrepancies.filter((x) => !state.resolutions[x.id]).map((x) => x.id)
  })
  const ready = unresolved.length === 0 && !processing

  const start = (reqId, sampleId, fromDevice) => {
    setLibraryFor(null)
    setProcessing({ reqId, sampleId, fromDevice })
  }

  const finish = () => {
    const { reqId, sampleId, fromDevice } = processing
    const req = required.find((r) => r.id === reqId)
    const sample = sampleOf(sampleId)
    patch({ docs: { ...state.docs, [reqId]: { sampleId, fromDevice, status: sample.type === req.type ? 'accepted' : 'rejected' } } })
    setProcessing(null)
  }

  return (
    <Screen>
      {shortCircuit ? (
        <ScreenHeader eyebrow="Step 4 · Documents" title={`No documents needed, ${firstName}`}>
          {shortCircuit}
        </ScreenHeader>
      ) : required.length === 0 ? (
        <ScreenHeader eyebrow="Step 4 · Documents" title={`Good news, ${firstName}: no documents needed`}>
          Everything we need came from verified sources.
        </ScreenHeader>
      ) : (
        <ScreenHeader eyebrow="Step 4 · Documents" title={`We need ${required.length === 1 ? 'just one document' : `${required.length} documents`}, ${firstName}`}>
          Based on what we’ve learned so far. Our AI reads each one, so you won’t retype anything.
        </ScreenHeader>
      )}

      {required.map((r) => {
        const d = docOf(r.id)
        const sample = d && sampleOf(d.sampleId)
        const isProcessing = processing?.reqId === r.id
        return (
          <Card key={r.id} className="space-y-4">
            <div className="flex items-start gap-3">
              <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-lg', d?.status === 'accepted' ? 'bg-verified-bg text-verified' : 'bg-brand-50 text-brand-600')}>
                {d?.status === 'accepted' ? <CheckCircle2 className="h-5 w-5" /> : <FileText className="h-5 w-5" />}
              </span>
              <div className="min-w-0">
                <h2 className="font-semibold text-ink">{r.title}</h2>
                <p className="mt-0.5 text-[13px] leading-relaxed text-ink-muted"><span className="font-medium text-ink-soft">Why: </span>{r.why}</p>
              </div>
            </div>

            {isProcessing ? (
              <Processing
                className="shadow-none"
                provider="Document AI · simulated"
                title={sampleOf(processing.sampleId).fileName}
                steps={[
                  { label: 'Reading document', detail: `${sampleOf(processing.sampleId).pages} page${sampleOf(processing.sampleId).pages > 1 ? 's' : ''} · text and tables`, ms: 1000 },
                  { label: 'Classifying document type', detail: sampleOf(processing.sampleId).classification.label, ms: 1000 },
                  ...(sampleOf(processing.sampleId).type === r.type
                    ? [
                        { label: 'Extracting key figures', detail: `${sampleOf(processing.sampleId).fields.length} fields found`, ms: 1200 },
                        { label: 'Cross-checking against verified data', detail: 'Business records and bank deposits', ms: 1100 },
                      ]
                    : []),
                ]}
                onDone={finish}
              />
            ) : d?.status === 'accepted' ? (
              <Extraction doc={sample} fromDevice={d.fromDevice} />
            ) : (
              <>
                {d?.status === 'rejected' && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm">
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                    <div>
                      <p className="font-semibold text-rose-900">That’s a {DOC_TYPES[sample.type].label.toLowerCase()}, not a {DOC_TYPES[r.type].short.toLowerCase()}.</p>
                      <p className="mt-0.5 text-rose-800">We detected “{sample.classification.label}” with {pct(sample.classification.confidence)} confidence. Please choose the {DOC_TYPES[r.type].short.toLowerCase()}.</p>
                    </div>
                  </motion.div>
                )}
                <div className="grid gap-2 sm:grid-cols-2">
                  <SecondaryButton onClick={() => setLibraryFor(r.id)} className="h-11 text-sm"><FolderOpen className="h-4 w-4" />Choose a sample</SecondaryButton>
                  <DeviceUpload onFile={(name) => {
                    const match = scenario.documents.find((x) => x.type === r.type)
                    start(r.id, match.id, name)
                  }} />
                </div>
              </>
            )}
          </Card>
        )
      })}

      {required.length > 0 && !Object.keys(state.docs).length && (
        <DemoHint>Pick from the sample library, or upload any file from your device. Uploaded files are never read or sent anywhere; we process the matching sample instead. Try the wrong document to see classification catch it.</DemoHint>
      )}

      <Card className="space-y-3">
        <p className="flex items-center gap-2 text-sm font-semibold text-ink"><CircleSlash className="h-4 w-4 text-verified" />What we won’t ask you for</p>
        <ul className="space-y-2.5">
          {waived.map((w) => (
            <li key={w.title} className="flex flex-col gap-0.5 text-sm sm:flex-row sm:gap-3">
              <span className="shrink-0 font-medium text-ink line-through decoration-slate-300 sm:w-40">{w.title}</span>
              <span className="text-ink-muted">{w.why}</span>
            </li>
          ))}
        </ul>
      </Card>

      <Actions note={!ready && required.length ? `${unresolved.length} item${unresolved.length === 1 ? '' : 's'} left` : undefined}>
        <PrimaryButton disabled={!ready} onClick={() => next()}>{required.length ? 'Continue' : 'See my results'}</PrimaryButton>
      </Actions>

      <SampleLibrary
        open={!!libraryFor}
        onOpenChange={(o) => !o && setLibraryFor(null)}
        requirement={required.find((r) => r.id === libraryFor)}
        onPick={(sampleId) => start(libraryFor, sampleId)}
      />
    </Screen>
  )
}

function DeviceUpload({ onFile }) {
  const ref = useRef(null)
  return (
    <>
      <input
        ref={ref}
        type="file"
        className="hidden"
        accept=".pdf,.png,.jpg,.jpeg,.xlsx,.csv"
        onChange={(e) => {
          const file = e.target.files?.[0]
          // The file is never read or transmitted. Only its name is used, for display.
          if (file) onFile(file.name)
          e.target.value = ''
        }}
      />
      <SecondaryButton onClick={() => ref.current?.click()} className="h-11 text-sm"><Upload className="h-4 w-4" />Upload from device</SecondaryButton>
    </>
  )
}

function SampleLibrary({ open, onOpenChange, requirement, onPick }) {
  const { scenario } = useStore()
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg rounded-2xl">
        <DialogTitle>Sample documents</DialogTitle>
        <DialogDescription>Synthetic files for {scenario.business.dba}. Choose one to upload{requirement ? ` for: ${requirement.title}` : ''}.</DialogDescription>
        <div className="mt-2 space-y-2">
          {scenario.documents.map((d) => {
            const Icon = d.fileName.endsWith('.xlsx') ? FileSpreadsheet : FileText
            return (
              <button key={d.id} type="button" onClick={() => onPick(d.id)} className="choice">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100"><Icon className="h-5 w-5 text-ink-soft" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-ink">{d.title}</span>
                  <span className="block truncate text-xs text-ink-muted">{d.fileName} · {d.pages} page{d.pages > 1 ? 's' : ''} · {d.size}</span>
                </span>
              </button>
            )
          })}
        </div>
      </DialogContent>
    </Dialog>
  )
}

function Extraction({ doc, fromDevice }) {
  const { state, patch } = useStore()
  return (
    <div className="space-y-4">
      {fromDevice && (
        <DemoHint>Your file “{fromDevice}” wasn’t read. We processed the sample “{doc.fileName}” in its place.</DemoHint>
      )}
      <div className="flex items-start gap-3 rounded-xl bg-extracted-bg/70 px-3.5 py-3 text-sm">
        <ScanText className="mt-0.5 h-4 w-4 shrink-0 text-extracted" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-ink">{doc.classification.label}</p>
          <p className="text-xs text-ink-muted">{doc.classification.detail}</p>
        </div>
        <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-extracted ring-1 ring-extracted-ring">{pct(doc.classification.confidence)}</span>
      </div>

      <div>
        <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-ink-muted"><Sparkles className="h-3.5 w-3.5 text-extracted" />Extracted</p>
        <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200">
          {doc.fields.map((f) => (
            <div key={f.key} className="flex items-start justify-between gap-3 px-3.5 py-2.5">
              <div className="min-w-0">
                <dt className="text-sm text-ink-soft">{f.label}</dt>
                <dd className="text-[11px] text-ink-muted">{f.ref}</dd>
              </div>
              <span className="shrink-0 text-right text-sm font-semibold tabular text-ink">{fmt(f)}</span>
            </div>
          ))}
        </dl>
      </div>

      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">Validation</p>
        <ul className="space-y-2">
          {doc.validations.map((v) => (
            <li key={v.label} className="flex gap-2.5 text-sm">
              {v.status === 'pass' ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-verified" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />}
              <span>
                <span className="text-ink">{v.label}</span>
                {v.detail && <span className="block text-xs text-ink-muted">{v.detail}</span>}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <AnimatePresence>
        {doc.discrepancies.map((x) => {
          const chosen = state.resolutions[x.id]
          return (
            <motion.div key={x.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className={cn('space-y-3 rounded-xl border p-4', chosen ? 'border-slate-200 bg-slate-50' : 'border-amber-300 bg-amber-50/60')}>
              <div className="flex gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                <div>
                  <p className="text-sm font-semibold text-ink">{x.title}</p>
                  <p className="mt-0.5 text-[13px] text-ink-muted">{x.detail}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {x.compare.map((c) => (
                  <div key={c.label} className="rounded-lg bg-white p-3 ring-1 ring-slate-200">
                    <p className="text-[11px] text-ink-muted">{c.label}</p>
                    <p className="mt-0.5 text-base font-semibold tabular text-ink">{money(c.value)}</p>
                    <SourceBadge source={c.source} via={c.via} className="mt-1.5" />
                  </div>
                ))}
              </div>
              <p className="text-sm font-semibold text-ink">{x.question}</p>
              <div className="space-y-2">
                {x.options.map((o) => (
                  <button key={o.value} type="button" data-selected={chosen === o.value} onClick={() => patch({ resolutions: { ...state.resolutions, [x.id]: o.value } })} className="choice flex-col items-start gap-0.5 py-2.5">
                    <span className="text-sm font-medium text-ink">{o.label}</span>
                    {chosen === o.value && <span className="text-xs text-brand-700">{o.effect}</span>}
                  </button>
                ))}
              </div>
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>
  )
}
