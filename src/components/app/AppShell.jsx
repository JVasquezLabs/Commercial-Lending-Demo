import { Link } from 'react-router-dom'
import { Eye, FlaskConical, SlidersHorizontal } from 'lucide-react'
import { openDemoPanel } from './DemoPanel'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetTrigger } from '@/components/ui/sheet'
import Logo from './Logo'
import StepRail from './StepRail'
import AppFile, { useApplicationFile } from './AppFile'
import DemoPanel from './DemoPanel'
import ResetDemo from './ResetDemo'
import { useStore } from '@/state/store'
import { useAutoAssetReport } from '@/services/assetReport'

/** Pinned one-line demo notice with the (deliberately quiet) entry to demo settings. Always 32px tall. */
export function DemoBanner() {
  return (
    <div className="sticky top-0 z-50 flex h-8 items-center gap-3 bg-ink px-4 text-[11px] font-medium text-slate-300 sm:text-xs">
      <p className="min-w-0 flex-1 truncate">
        <FlaskConical className="mr-1.5 inline h-3 w-3 -translate-y-px text-amber-300" />
        <span className="font-semibold text-white">Demonstration.</span>
        <span className="sm:hidden"> Synthetic data only.</span>
        <span className="hidden sm:inline"> All people, businesses and data are synthetic. Everything runs in your browser, except the optional live Plaid Sandbox connection.</span>
      </p>
      <button
        type="button"
        onClick={openDemoPanel}
        className="inline-flex shrink-0 items-center gap-1 text-slate-300 underline decoration-slate-500 underline-offset-2 transition hover:text-white"
      >
        <SlidersHorizontal className="h-3 w-3" />
        Demo settings
      </button>
    </div>
  )
}

export default function AppShell({ children }) {
  const { state } = useStore()
  useAutoAssetReport()
  const { total } = useApplicationFile()
  const showRail = state.screen !== 'overview'

  return (
    <div className="min-h-screen">
      <DemoBanner />
      <header className="sticky top-8 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="flex h-14 items-center justify-between gap-4">
            <Link to="/" aria-label="Home"><Logo /></Link>
            <div className="flex items-center gap-2">
            <ResetDemo />
            <Sheet>
              <SheetTrigger asChild>
                <button type="button" className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-ink lg:hidden">
                  <Eye className="h-3.5 w-3.5" />
                  UW sees{total ? ` · ${total}` : ''}
                </button>
              </SheetTrigger>
              <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto rounded-t-2xl">
                <SheetHeader className="sr-only">
                  <SheetTitle>What underwriting sees right now</SheetTitle>
                  <SheetDescription>The lender-side view of this application, with the source of every detail.</SheetDescription>
                </SheetHeader>
                <AppFile />
              </SheetContent>
            </Sheet>
            </div>
          </div>
          {showRail && <div className="pb-3"><StepRail /></div>}
        </div>
      </header>

      <div className="mx-auto grid max-w-5xl gap-8 px-4 py-6 sm:px-6 sm:py-10 lg:grid-cols-[minmax(0,1fr)_300px]">
        <main className="mx-auto w-full max-w-xl lg:mx-0">{children}</main>
        <aside className="hidden lg:block">
          <div className="sticky top-36 max-h-[calc(100vh-10rem)] overflow-y-auto rounded-2xl">
            <AppFile />
          </div>
        </aside>
      </div>
      <DemoPanel />
    </div>
  )
}
