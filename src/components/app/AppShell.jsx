import { Link } from 'react-router-dom'
import { Eye, FlaskConical, BriefcaseBusiness } from 'lucide-react'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetTrigger } from '@/components/ui/sheet'
import Logo from './Logo'
import StepRail from './StepRail'
import AppFile, { useApplicationFile } from './AppFile'
import DemoPanel from './DemoPanel'
import ResetDemo from './ResetDemo'
import { useStore } from '@/state/store'

export function DemoBanner() {
  return (
    <div className="bg-ink px-4 py-1.5 text-center text-[11px] font-medium text-slate-300 sm:text-xs">
      <FlaskConical className="mr-1.5 inline h-3 w-3 -translate-y-px text-amber-300" />
      <span className="font-semibold text-white">Demonstration.</span> All people, businesses and data are synthetic. Everything runs in your browser, except the optional live Plaid Sandbox connection.
    </div>
  )
}

export default function AppShell({ children }) {
  const { state } = useStore()
  const { total } = useApplicationFile()
  const showRail = state.screen !== 'overview'

  return (
    <div className="min-h-screen">
      <DemoBanner />
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="flex h-14 items-center justify-between gap-4">
            <Link to="/" aria-label="Home"><Logo /></Link>
            <div className="flex items-center gap-2">
            <Link to="/lender" title="Lender view" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-ink transition hover:bg-slate-50">
              <BriefcaseBusiness className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Lender view</span>
            </Link>
            <ResetDemo />
            <Sheet>
              <SheetTrigger asChild>
                <button type="button" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-ink lg:hidden">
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
          <div className="card-surface sticky top-36 max-h-[calc(100vh-10rem)] overflow-y-auto p-5">
            <AppFile />
          </div>
        </aside>
      </div>
      <DemoPanel />
    </div>
  )
}
