export default function ProductFeatures({ features, title }) {
  return (
    <section className="py-16 md:py-24 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl md:text-4xl font-bold text-center mb-12" style={{ color: "#0F2A47" }}>
          {title}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {features.map((feature, idx) => (
            <div key={idx} className="bg-white rounded-2xl p-8 shadow-sm hover:shadow-md transition-shadow">
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center mb-4"
                style={{ backgroundColor: "#7ECFD3" }}
              >
                <div style={{ color: "white" }}>{feature.icon}</div>
              </div>
              <h3 className="text-xl font-bold mb-3" style={{ color: "#0F2A47" }}>
                {feature.title}
              </h3>
              <p style={{ color: "#5A6F7F" }}>{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
