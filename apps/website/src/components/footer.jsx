import { Link } from "react-router-dom"
import { redirectToPortalApply } from '../lib/portalNavigation'

export default function Footer() {
  const handleApplyNow = () => {
    redirectToPortalApply()
  }

  return (
    <footer className="py-12 md:py-16" style={{ backgroundColor: "#0F2A47" }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          {/* Brand */}
          <div>
            <h3 className="text-2xl font-bold text-white mb-2">Commercial Lending Demo</h3>
            <p className="text-sm text-gray-300">Fair-cost loans for growing businesses.</p>
          </div>

          <div>
            {/* Quick Links (Company) - commented out while pages are not ready

            <h4 className="font-bold text-white mb-4">Company</h4>
            <ul className="space-y-2 text-sm text-gray-300">
              <li>
                <Link to="#" className="hover:text-white transition">
                  About
                </Link>
              </li>
              <li>
                <Link to="#" className="hover:text-white transition">
                  Blog
                </Link>
              </li>
              <li>
                <Link to="#" className="hover:text-white transition">
                  Careers
                </Link>
              </li>
            </ul>
          */}
          </div>


          {/* Legal */}
          <div>
            <h4 className="font-bold text-white mb-4">Legal</h4>
            <ul className="space-y-2 text-sm text-gray-300">
              <li>
                <Link to="/privacy-policy" className="hover:text-white transition">
                  Privacy
                </Link>
              </li>
              {/* Terms and Contact links are commented out until those pages are added
              <li>
                <Link to="#" className="hover:text-white transition">
                  Terms
                </Link>
              </li>
              <li>
                <Link to="#" className="hover:text-white transition">
                  Contact
                </Link>
              </li>
              */}
            </ul>
          </div>

          {/* CTA */}
          <div>
            <h4 className="font-bold text-white mb-4">Get Started</h4>
            <button
              onClick={handleApplyNow}
              className="w-full px-4 py-2 rounded-full font-semibold text-white hover:opacity-90 transition-opacity"
              style={{ backgroundColor: "#7ECFD3", color: "#0F2A47" }}
            >
              Apply Now
            </button>
          </div>
        </div>

        {/* Bottom */}
        <div className="border-t border-gray-700 pt-8 text-center text-sm text-gray-400">
          <p>&copy; 2025 Commercial Lending Demo. All rights reserved.</p>
        </div>
      </div>
    </footer>
  )
}
