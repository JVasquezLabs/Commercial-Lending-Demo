export default function ProductHowItWorks({ steps }) {
  return (
    <section className="py-16 md:py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl md:text-4xl font-bold text-center mb-12" style={{ color: "#0F2A47" }}>
          How It Works
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {steps.map((step) => (
            <div key={step.number} className="relative">
              {/* Connector line */}
              {step.number < steps.length && (
                <div
                  className="hidden lg:block absolute top-20 left-1/2 w-full h-1"
                  style={{
                    backgroundColor: "#7ECFD3",
                    transform: "translateX(50%)",
                    width: "calc(100% + 24px)",
                  }}
                ></div>
              )}

              <div className="relative flex flex-col items-center">
                {/* Number Badge */}
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center font-bold text-white mb-4 relative z-10"
                  style={{ backgroundColor: "#0F2A47" }}
                >
                  {step.number}
                </div>

                <div
                  className="w-20 h-20 rounded-full flex items-center justify-center mb-4"
                  style={{ backgroundColor: "#7ECFD3" }}
                >
                  <div style={{ color: "white", fontSize: "32px" }}>{step.icon}</div>
                </div>

                {/* Content */}
                <h3 className="text-lg font-bold text-center mb-2" style={{ color: "#0F2A47" }}>
                  {step.title}
                </h3>
                <p className="text-center text-sm" style={{ color: "#5A6F7F" }}>
                  {step.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
