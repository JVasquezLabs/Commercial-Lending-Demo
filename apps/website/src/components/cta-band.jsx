import { redirectToPortalApply } from '../lib/portalNavigation'

export default function CTABand() {
  const handleGetStarted = () => {
    redirectToPortalApply()
  }

  return (
    <section className="py-16 md:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center space-y-6">
          <h2 className="text-3xl md:text-4xl font-bold text-balance" style={{ color: "#0F2A47" }}>
            Ready to Grow Your Business?
          </h2>
          <p className="text-lg max-w-2xl mx-auto text-balance" style={{ color: "#5A6F7F" }}>
            Unlock your business's potential today. Get the funding you need with the speed and simplicity you deserve.
          </p>
          <button
            onClick={handleGetStarted}
            className="inline-block px-8 py-3 rounded-full font-semibold text-white text-lg hover:opacity-90 transition-opacity"
            style={{ backgroundColor: "#0F2A47" }}
          >
            Get Started Now
          </button>
        </div>
      </div>
    </section>
  )
}
