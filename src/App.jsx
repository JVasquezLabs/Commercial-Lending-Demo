import Logo from '@/components/app/Logo'

// Temporary placeholder while the borrower journey is being built.
export default function App() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <div className="max-w-md space-y-4 text-center">
        <Logo className="justify-center" />
        <h1 className="text-2xl font-semibold text-ink">An AI-native small business lending demo</h1>
        <p className="text-ink-muted">The interactive prototype is being built. All data in this demo is synthetic.</p>
      </div>
    </main>
  )
}
