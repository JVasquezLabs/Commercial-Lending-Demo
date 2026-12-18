import { HeapTrackedButton } from "./heap-track"
import { redirectToPortalApply } from '../lib/portalNavigation'

export default function ProductCTABand({ productType }) {
  const handleGetStarted = () => {
    redirectToPortalApply()
  }

  return (
    <section className="py-16 md:py-24" style={{ backgroundColor: "#0F2A47" }}>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h2 className="text-3xl md:text-4xl font-bold mb-4 text-white">Ready to Get Your Funding?</h2>
        <p className="text-lg mb-8 text-white/90">
          Start your pre-qualification process today and find out how much you could get approved for.
        </p>
        <HeapTrackedButton
          onClick={handleGetStarted}
          eventName={`final_cta_${productType.toLowerCase().replace(/\s+/g, "_")}`}
          className="px-8 py-3 rounded-full font-semibold text-white hover:opacity-90 transition-opacity"
          style={{ backgroundColor: "#7ECFD3" }}
        >
          Get Pre-Qualified Now
        </HeapTrackedButton>
      </div>
    </section>
  )
}
