import { useEffect } from 'react'
import { redirectToPortalApply } from '../lib/portalNavigation'

export default function ApplyRedirect() {
  useEffect(() => {
    redirectToPortalApply()
  }, [])

  return (
    <section className="min-h-screen flex items-center justify-center bg-white">
      <div className="text-center space-y-4">
        <p className="text-sm uppercase tracking-widest text-gray-500">Redirecting</p>
        <h1 className="text-2xl font-semibold text-gray-900">Taking you to the Commercial Lending Demo portal…</h1>
        <p className="text-gray-500">If nothing happens, <button className="underline text-blue-600" onClick={() => redirectToPortalApply()}>click here</button>.</p>
      </div>
    </section>
  )
}
