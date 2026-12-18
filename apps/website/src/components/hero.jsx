import { redirectToPortalApply } from '../lib/portalNavigation'

export default function Hero() {
  const handleGetStarted = () => {
    redirectToPortalApply()
  }

  return (
    <section className="py-12 md:py-24 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 items-center">
          {/* Left Content */}
          <div className="space-y-6">
            <h1 className="text-4xl md:text-5xl font-bold leading-tight text-balance" style={{ color: "#0F2A47" }}>
              Fair-Cost Loans for Your Growing Business
            </h1>
            <p className="text-lg text-balance" style={{ color: "#5A6F7F" }}>
              Get matched with the perfect loan program for your business needs. No hidden fees, transparent terms, and
              quick qualification process.
            </p>
            <button
              onClick={handleGetStarted}
              className="px-8 py-3 rounded-full font-semibold text-white hover:opacity-90 transition-opacity"
              style={{ backgroundColor: "#0F2A47" }}
            >
              Get Started Now
            </button>
          </div>

          {/* Right Image */}
          <div className="relative">
            <div className="relative rounded-3xl overflow-hidden">
              <img src="/business-team-meeting-planning.jpg" alt="Business team meeting" className="w-full h-auto" />
            </div>
            {/* Decorative Elements */}
            <div
              className="absolute -bottom-4 -right-4 w-32 h-32 rounded-full opacity-20"
              style={{ backgroundColor: "#7ECFD3" }}
            ></div>
            <div
              className="absolute -top-4 -left-4 w-24 h-24 rounded-full opacity-20"
              style={{ backgroundColor: "#F5E6E0" }}
            ></div>
          </div>
        </div>
      </div>
    </section>
  )
}
