export default function ProductEligibility({ title, description, requirements }) {
  return (
    <section className="py-16 md:py-24 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          {/* Left Content */}
          <div>
            <h2 className="text-3xl md:text-4xl font-bold mb-4" style={{ color: "#0F2A47" }}>
              {title}
            </h2>
            <p className="text-lg mb-8" style={{ color: "#5A6F7F" }}>
              {description}
            </p>
          </div>

          {/* Right Checklist */}
          <div className="space-y-4">
            {requirements.map((req, idx) => (
              <div key={idx} className="flex items-start gap-4">
                <div
                  className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mt-1"
                  style={{ backgroundColor: "#7ECFD3" }}
                >
                  <span style={{ color: "white", fontWeight: "bold" }}>✓</span>
                </div>
                <p style={{ color: "#0F2A47" }} className="font-medium">
                  {req}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
