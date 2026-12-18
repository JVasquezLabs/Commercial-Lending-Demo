import { Star } from "lucide-react"

export default function Testimonials() {
  const testimonials = [
    {
      name: "Sarah Johnson",
      title: "Founder & CEO",
      company: "Johnson Retail Co.",
      content:
        "Commercial Lending Demo made the loan process incredibly simple. We got funding within 24 hours and could focus on growing our business instead of dealing with paperwork.",
      rating: 5,
    },
    {
      name: "Michael Chen",
      title: "Owner",
      company: "Chen Tech Solutions",
      content:
        "The transparency and speed were exactly what we needed. No hidden fees, no surprises. Highly recommend to any business owner looking for funding.",
      rating: 5,
    },
    {
      name: "Lisa Rodriguez",
      title: "Co-founder",
      company: "Rodriguez & Partners",
      content:
        "Working with Commercial Lending Demo was seamless. Their team understood our needs and connected us with the perfect lender. Great experience overall!",
      rating: 5,
    },
  ]

  return (
    <section className="py-16 md:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold mb-2 text-balance" style={{ color: "#0F2A47" }}>
            What Our Customers Say
          </h2>
          <p className="text-lg" style={{ color: "#5A6F7F" }}>
            Join hundreds of businesses that have successfully grown with Commercial Lending Demo.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {testimonials.map((testimonial, index) => (
            <div
              key={index}
              className="p-6 rounded-2xl border"
              style={{ backgroundColor: "#F5E6E0", borderColor: "#E0D0CA" }}
            >
              <div className="flex gap-1 mb-4">
                {[...Array(testimonial.rating)].map((_, i) => (
                  <Star key={i} size={16} fill="#0F2A47" style={{ color: "#0F2A47" }} />
                ))}
              </div>
              <p className="mb-6" style={{ color: "#5A6F7F" }}>
                "{testimonial.content}"
              </p>
              <div>
                <p className="font-bold" style={{ color: "#0F2A47" }}>
                  {testimonial.name}
                </p>
                <p className="text-sm" style={{ color: "#5A6F7F" }}>
                  {testimonial.title}, {testimonial.company}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
