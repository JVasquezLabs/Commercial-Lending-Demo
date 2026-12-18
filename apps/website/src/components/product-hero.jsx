import { HeapTrackedButton } from "./heap-track"
import { redirectToPortalApply } from '../lib/portalNavigation'

export default function ProductHero({
  title,
  subtitle,
  description,
  productType,
  imageUrl = "/business-funding.jpg",
}) {
  const handleGetStarted = () => {
    redirectToPortalApply()
  }

  return (
    <section className="py-12 md:py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 items-center">
          {/* Left Content */}
          <div className="space-y-6">
            <div>
              <p className="text-sm font-semibold mb-2" style={{ color: "#7ECFD3" }}>
                {subtitle}
              </p>
              <h1 className="text-4xl md:text-5xl font-bold leading-tight text-balance" style={{ color: "#0F2A47" }}>
                {title}
              </h1>
            </div>
            <p className="text-lg text-balance" style={{ color: "#5A6F7F" }}>
              {description}
            </p>
            <HeapTrackedButton
              onClick={handleGetStarted}
              eventName={`cta_click_${productType.toLowerCase().replace(/\s+/g, "_")}`}
              className="px-8 py-3 rounded-full font-semibold text-white hover:opacity-90 transition-opacity"
              style={{ backgroundColor: "#0F2A47" }}
            >
              Get Pre-Qualified
            </HeapTrackedButton>
          </div>

          {/* Right Image */}
          <div className="relative">
            <div className="relative rounded-3xl overflow-hidden">
              <img src={imageUrl || "/placeholder.svg"} alt={title} className="w-full h-auto" />
            </div>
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
