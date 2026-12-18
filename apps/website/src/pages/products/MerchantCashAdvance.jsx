import Header from "../../components/header"
import Footer from "../../components/footer"
import ProductHero from "../../components/product-hero"
import ProductFeatures from "../../components/product-features"
import ProductHowItWorks from "../../components/product-how-it-works"
import ProductEligibility from "../../components/product-eligibility"
import ProductFAQ from "../../components/product-faq"
import ProductCTABand from "../../components/product-cta-band"
import { Zap, BarChart3, CreditCard } from "lucide-react"

export default function MerchantCashAdvancePage() {
  const features = [
    {
      title: "No Fixed Payments",
      description: "Pay back a percentage of daily credit card sales. Payments adjust with your revenue.",
      icon: <CreditCard size={32} />,
    },
    {
      title: "Quick Approval",
      description: "Approved in as little as 24 hours with minimal documentation required.",
      icon: <Zap size={32} />,
    },
    {
      title: "Simple Process",
      description: "Based on your credit card sales history - the easier way to get funded.",
      icon: <BarChart3 size={32} />,
    },
  ]

  const steps = [
    {
      number: 1,
      title: "Quick Application",
      description: "Fill out a brief form and share your recent credit card processing statements.",
      icon: "📱",
    },
    {
      number: 2,
      title: "Fast Underwriting",
      description: "Our team reviews your sales data and provides a funding offer quickly.",
      icon: "⚡",
    },
    {
      number: 3,
      title: "Accept Offer",
      description: "Review your advance amount and repayment terms - no surprises.",
      icon: "✓",
    },
    {
      number: 4,
      title: "Receive Funds",
      description: "Money deposited into your account within 24 hours of acceptance.",
      icon: "$",
    },
  ]

  const requirements = [
    "Business processing at least $10,000 in monthly credit card sales",
    "Business in operation for at least 6 months",
    "Valid business license and tax ID",
    "Active business bank account",
    "Access to credit card processing statements",
  ]

  const faqs = [
    {
      question: "How much can I get with a merchant cash advance?",
      answer:
        "Advance amounts typically range from $5,000 to $250,000, based on your monthly credit card sales volume.",
    },
    {
      question: "How does repayment work?",
      answer:
        "You repay a fixed percentage of your daily credit card sales. When sales are lower, your daily payments are lower.",
    },
    {
      question: "Is there a personal guarantee?",
      answer: "No personal guarantee is required. The advance is based solely on your business credit card sales.",
    },
    {
      question: "How quickly can I get approved?",
      answer:
        "Most businesses receive approval within 24 hours and can have funds in their account by the next business day.",
    },
  ]

  return (
    <>
      <Header />
      <ProductHero
        title="Merchant Cash Advance"
        subtitle="Credit Card Based Funding"
        description="Flexible funding based on your credit card sales. Pay back a percentage of daily sales with no fixed payments."
        productType="merchant-cash-advance"
      />
      <ProductFeatures features={features} title="Benefits of Merchant Cash Advance" />
      <ProductHowItWorks steps={steps} />
      <ProductEligibility
        title="Who Qualifies?"
        description="Our merchant cash advance is perfect for businesses with consistent credit card sales looking for flexible funding. Here's what we look for:"
        requirements={requirements}
      />
      <ProductFAQ faqs={faqs} />
      <ProductCTABand productType="merchant-cash-advance" />
      <Footer />
    </>
  )
}
