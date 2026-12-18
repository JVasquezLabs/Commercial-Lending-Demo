import { Link } from "react-router-dom"
import { Zap, TrendingUp, Wrench, CreditCard } from "lucide-react"

export default function ProductsOverview() {
  const products = [
    {
      id: 1,
      title: "Working Capital",
      description: "Get flexible funding to cover day-to-day operating expenses and seize growth opportunities.",
      icon: <TrendingUp size={32} />,
      href: "/products/working-capital",
    },
    {
      id: 2,
      title: "Merchant Cash Advance",
      description: "Fast access to capital based on your credit card sales, perfect for seasonal businesses.",
      icon: <CreditCard size={32} />,
      href: "/products/merchant-cash-advance",
    },
    {
      id: 3,
      title: "Equipment Financing",
      description: "Finance the equipment you need with flexible terms tailored to your business.",
      icon: <Wrench size={32} />,
      href: "/products/equipment-financing",
    },
    {
      id: 4,
      title: "Line of Credit",
      description: "Flexible access to funds when you need them, only pay for what you use.",
      icon: <Zap size={32} />,
      href: "/products/line-of-credit",
    },
  ]

  return (
    <section className="py-16 md:py-24 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold mb-4 text-balance" style={{ color: "#0F2A47" }}>
            Our Funding Solutions
          </h2>
          <p className="text-lg max-w-2xl mx-auto text-balance" style={{ color: "#5A6F7F" }}>
            Choose the funding solution that works best for your business needs
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.map((product) => (
            <Link
              key={product.id}
              to={product.href}
              className="group bg-white rounded-2xl p-8 shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-2"
            >
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform"
                style={{ backgroundColor: "#7ECFD3" }}
              >
                <div style={{ color: "white" }}>{product.icon}</div>
              </div>
              <h3 className="text-xl font-bold mb-3" style={{ color: "#0F2A47" }}>
                {product.title}
              </h3>
              <p style={{ color: "#5A6F7F" }} className="text-sm">
                {product.description}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
