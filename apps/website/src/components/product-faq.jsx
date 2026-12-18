import { useState } from "react"
import { ChevronDown } from "lucide-react"

export default function ProductFAQ({ faqs }) {
  const [openIndex, setOpenIndex] = useState(null)

  return (
    <section className="py-16 md:py-24 bg-white">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl md:text-4xl font-bold text-center mb-12" style={{ color: "#0F2A47" }}>
          Frequently Asked Questions
        </h2>
        <div className="space-y-4">
          {faqs.map((faq, idx) => (
            <div key={idx} className="border rounded-lg overflow-hidden" style={{ borderColor: "#E0E0E0" }}>
              <button
                onClick={() => setOpenIndex(openIndex === idx ? null : idx)}
                className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
              >
                <h3 className="text-lg font-semibold text-left" style={{ color: "#0F2A47" }}>
                  {faq.question}
                </h3>
                <ChevronDown
                  size={20}
                  style={{
                    color: "#0F2A47",
                    transform: openIndex === idx ? "rotate(180deg)" : "rotate(0deg)",
                    transition: "transform 0.2s",
                  }}
                />
              </button>
              {openIndex === idx && (
                <div className="px-6 py-4 bg-gray-50 border-t" style={{ borderColor: "#E0E0E0" }}>
                  <p style={{ color: "#5A6F7F" }}>{faq.answer}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
