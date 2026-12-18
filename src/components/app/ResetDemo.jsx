import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { RotateCcw } from 'lucide-react'
import { useStore } from '@/state/store'
import { cn } from '@/lib/utils'

/**
 * Clears all saved demo state and returns to the landing page.
 * Two taps (the first arms it) so a presenter can't wipe a demo by accident.
 */
export default function ResetDemo({ variant = 'header', className, onDone }) {
  const { resetDemo } = useStore()
  const navigate = useNavigate()
  const [armed, setArmed] = useState(false)

  useEffect(() => {
    if (!armed) return undefined
    const t = setTimeout(() => setArmed(false), 4000)
    return () => clearTimeout(t)
  }, [armed])

  const click = () => {
    if (!armed) return setArmed(true)
    resetDemo()
    onDone?.()
    navigate('/')
  }

  if (variant === 'block') {
    return (
      <button
        type="button"
        onClick={click}
        className={cn(
          'inline-flex h-12 items-center justify-center gap-2 rounded-xl border px-5 text-[15px] font-semibold transition',
          armed ? 'border-rose-300 bg-rose-50 text-rose-700' : 'border-slate-200 bg-white text-ink hover:bg-slate-50',
          className,
        )}
      >
        <RotateCcw className="h-4 w-4" />
        {armed ? 'Tap again to clear everything' : 'Reset demo'}
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={click}
      title="Clear all demo data and start over"
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition',
        armed ? 'border-rose-300 bg-rose-50 text-rose-700' : 'border-slate-200 text-ink hover:bg-slate-50',
        className,
      )}
    >
      <RotateCcw className="h-3.5 w-3.5" />
      {armed ? 'Confirm' : <><span className="sm:hidden">Reset</span><span className="hidden sm:inline">Reset demo</span></>}
    </button>
  )
}
