import Header from "../../components/header"
import Footer from "../../components/footer"
import ProductHero from "../../components/product-hero"
import ProductFeatures from "../../components/product-features"
import ProductHowItWorks from "../../components/product-how-it-works"
import ProductEligibility from "../../components/product-eligibility"
import ProductFAQ from "../../components/product-faq"
import ProductCTABand from "../../components/product-cta-band"
import { Clock, TrendingUp, DollarSign } from "lucide-react"

export default function WorkingCapitalPage() {
  const features = [
    {
      title: "Fast Funding",
      description: "Get approved and funded in as little as 24-48 hours to meet immediate business needs.",
      icon: <Clock size={32} />,
    },
    {
      title: "Flexible Terms",
      description: "Choose repayment schedules that match your cash flow and business cycle.",
      icon: <TrendingUp size={32} />,
    },
    {
      title: "Quick Qualification",
      description: "No lengthy paperwork. Simple application process with minimal documentation required.",
      icon: <DollarSign size={32} />,
    },
  ]

  const steps = [
    {
      number: 1,
      title: "Apply Online",
      description: "Complete our simple online application in just a few minutes.",
      icon: "📝",
    },
    {
      number: 2,
      title: "Get Decision",
      description: "Receive a funding decision within 24 hours of application.",
      icon: "✓",
    },
    {
      number: 3,
      title: "Review Terms",
      description: "Our team will walk you through your personalized funding offer.",
      icon: "📋",
    },
    {
      number: 4,
      title: "Get Funded",
      description: "Funds deposited directly to your business account quickly.",
      icon: "$",
    },
  ]

  const requirements = [
    "Business in operation for at least 6 months",
    "Minimum $20,000 annual revenue",
    "Valid business license and tax ID",
    "Business credit score of 500+",
    "Active business bank account",
  ]

  const faqs = [
    {
      question: "How much working capital can I borrow?",
      answer:
        "Working capital loans typically range from $5,000 to $500,000, depending on your business revenue and credit profile.",
    },
    {
      question: "What can I use working capital for?",
      answer:
        "You can use working capital for inventory, payroll, marketing, equipment, or any other legitimate business expenses.",
    },
    {
      question: "How quickly will I get funded?",
      answer: "Once approved, most businesses receive funding within 24-48 hours of final documentation.",
    },
    {
      question: "What are the repayment terms?",
      answer:
        "Repayment terms are flexible and typically range from 3 to 24 months, depending on the loan amount and your business needs.",
    },
  ]

  return (
    <>
      <Header />
      <ProductHero
        title="Working Capital Loans"
        subtitle="Working Capital Solutions"
        description="Quick, flexible funding to keep your business operations running smoothly. Get approved in 24 hours with minimal documentation."
        productType="working-capital"
      />
      <ProductFeatures features={features} title="Why Choose Our Working Capital Loans" />
      <ProductHowItWorks steps={steps} />
      <ProductEligibility
        title="Who Qualifies?"
        description="Our working capital loans are designed for established businesses looking for fast, flexible funding solutions. Here's what we typically require:"
        requirements={requirements}
      />
      <ProductFAQ faqs={faqs} />
      <ProductCTABand productType="working-capital" />
      <Footer />
    </>
  )
}
