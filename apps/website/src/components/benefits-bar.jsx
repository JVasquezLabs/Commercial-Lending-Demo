import { CheckCircle, Clock, DollarSign } from "lucide-react"

export default function BenefitsBar() {
  const benefits = [
    {
      icon: <CheckCircle size={48} strokeWidth={1.5} />,
      title: "500+ credit score can apply",
      description: "Low credit requirements make Commercial Lending Demo accessible to more business owners.",
    },
    {
      icon: <Clock size={48} strokeWidth={1.5} />,
      title: "Pre-qualified in minutes",
      description: "Quick pre-qualification process designed for busy entrepreneurs.",
    },
    {
      icon: <DollarSign size={48} strokeWidth={1.5} />,
      title: "Funded as fast as same day",
      description: "Get funding quickly so you can focus on growing your business.",
    },
  ]

  return (
    <section className="py-16 md:py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {benefits.map((benefit, index) => (
            <div key={index} className="p-8 rounded-2xl bg-gray-50 border border-gray-100 flex flex-col gap-4">
              <div style={{ color: "#7ECFD3" }}>{benefit.icon}</div>
              <h3 className="text-lg font-bold" style={{ color: "#0F2A47" }}>
                {benefit.title}
              </h3>
              <p className="text-sm" style={{ color: "#5A6F7F" }}>
                {benefit.description}
              </p>
            </div>
          ))}
        </div>

        <div className="text-center mt-8">
          <p className="text-sm" style={{ color: "#5A6F7F" }}>
            Contingent upon approval and time of the approval
          </p>
        </div>
      </div>
    </section>
  )
}
