import { Clock, Users, FileText, Banknote } from "lucide-react"

export default function Steps() {
  const steps = [
    {
      number: "1",
      icon: <Clock size={40} strokeWidth={1.5} />,
      title: "Prequalify",
      subtitle: "Fast",
    },
    {
      number: "2",
      icon: <Users size={40} strokeWidth={1.5} />,
      title: "Talk to our",
      subtitle: "Experts",
    },
    {
      number: "3",
      icon: <FileText size={40} strokeWidth={1.5} />,
      title: "Review your",
      subtitle: "Offer",
    },
    {
      number: "4",
      icon: <Banknote size={40} strokeWidth={1.5} />,
      title: "Get",
      subtitle: "Funded",
    },
  ]

  return (
    <section className="py-16 md:py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-bold mb-6 text-balance" style={{ color: "#0F2A47" }}>
            Get Prequalified in Minutes & Funded in Days.
          </h2>
          <p className="text-xl max-w-3xl mx-auto text-balance" style={{ color: "#5A6F7F" }}>
            We fully invest in our clients' success. Our services and support make it easier for business owners and
            entrepreneurs to grow and achieve results – today and into the future.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mt-16">
          {steps.map((step, index) => (
            <div key={index} className="flex flex-col items-center text-center">
              <div className="relative mb-6">
                <div
                  className="w-24 h-24 rounded-full flex items-center justify-center relative"
                  style={{ backgroundColor: "#7ECFD3" }}
                >
                  <div style={{ color: "white" }}>{step.icon}</div>
                  {/* Numbered badge */}
                  <div
                    className="absolute -top-2 -left-2 w-10 h-10 rounded-full flex items-center justify-center font-bold text-white text-lg"
                    style={{ backgroundColor: "#0F2A47" }}
                  >
                    {step.number}
                  </div>
                </div>
              </div>
              <h3 className="text-lg font-bold mb-1" style={{ color: "#0F2A47" }}>
                {step.title}
              </h3>
              <p className="font-bold text-lg" style={{ color: "#7ECFD3" }}>
                {step.subtitle}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
