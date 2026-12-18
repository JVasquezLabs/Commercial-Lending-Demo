import { useState } from "react"
import { Link } from "react-router-dom"
import { Menu, X } from "lucide-react"
import { redirectToPortalApply, redirectToPortalDashboard } from '../lib/portalNavigation'

export default function Header() {
  const [isOpen, setIsOpen] = useState(false)

  const handleGetStarted = () => {
    redirectToPortalApply()
  }

  const handleBorrowerLogin = () => {
    redirectToPortalDashboard()
  }

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-gray-100 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex-shrink-0">
            <Link to="/" className="text-2xl font-bold" style={{ color: "#0F2A47" }}>
              Commercial Lending Demo
            </Link>
          </div>

          {/* Desktop CTA Buttons */}
          <div className="hidden md:flex items-center gap-4">
            <button
              onClick={handleBorrowerLogin}
              className="px-6 py-2 rounded-full font-semibold border-2 hover:bg-gray-50 transition-colors"
              style={{ color: "#0F2A47", borderColor: "#0F2A47" }}
            >
              Borrower Login
            </button>
            <button
              onClick={handleGetStarted}
              className="px-6 py-2 rounded-full font-semibold text-white hover:opacity-90 transition-opacity"
              style={{ backgroundColor: "#0F2A47" }}
            >
              Get started
            </button>
          </div>

          {/* Mobile Menu Button */}
          <button className="md:hidden" onClick={() => setIsOpen(!isOpen)} aria-label="Toggle menu">
            {isOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {/* Mobile Navigation */}
        {isOpen && (
          <nav className="md:hidden pb-4 space-y-3">
            <button
              onClick={handleGetStarted}
              className="block w-full px-6 py-2 rounded-full font-semibold text-white hover:opacity-90 transition-opacity"
              style={{ backgroundColor: "#0F2A47" }}
            >
              Get started
            </button>
            <button
              onClick={handleBorrowerLogin}
              className="block w-full px-6 py-2 rounded-full font-semibold text-center border-2 hover:bg-gray-50 transition-colors"
              style={{ color: "#0F2A47", borderColor: "#0F2A47" }}
            >
              Borrower Login
            </button>
          </nav>
        )}
      </div>
    </header>
  )
}
