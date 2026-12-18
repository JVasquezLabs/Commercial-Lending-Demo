import Header from "../../components/header"
import Footer from "../../components/footer"
import ProductHero from "../../components/product-hero"
import ProductFeatures from "../../components/product-features"
import ProductHowItWorks from "../../components/product-how-it-works"
import ProductEligibility from "../../components/product-eligibility"
import ProductFAQ from "../../components/product-faq"
import ProductCTABand from "../../components/product-cta-band"
import { Wrench, TrendingUp, Lock } from "lucide-react"

export default function EquipmentFinancingPage() {
  const features = [
    {
      title: "Equipment-Backed Financing",
      description: "Lower rates because the equipment itself serves as collateral for the loan.",
      icon: <Wrench size={32} />,
    },
    {
      title: "Flexible Terms",
      description: "Repayment terms typically match the useful life of your equipment.",
      icon: <TrendingUp size={32} />,
    },
    {
      title: "Fast Approval",
      description: "Get approved quickly and start using your equipment to grow your business.",
      icon: <Lock size={32} />,
    },
  ]

  const steps = [
    {
      number: 1,
      title: "Identify Equipment",
      description: "Determine what equipment your business needs and get pricing quotes.",
      icon: "🏗️",
    },
    {
      number: 2,
      title: "Submit Application",
      description: "Provide equipment specifications and your business financial information.",
      icon: "📝",
    },
    {
      number: 3,
      title: "Get Approved",
      description: "Receive approval with competitive rates based on equipment value.",
      icon: "✓",
    },
    {
      number: 4,
      title: "Purchase & Use",
      description: "We work with vendors to ensure a seamless purchase and delivery process.",
      icon: "$",
    },
  ]

  const requirements = [
    "Business in operation for at least 12 months",
    "Minimum annual revenue of $50,000",
    "Valid business license and tax ID",
    "Business credit score of 550+",
    "Detailed equipment quotes and specifications",
  ]

  const faqs = [
    {
      question: "What types of equipment can I finance?",
      answer:
        "We can finance most business equipment including machinery, vehicles, computers, furniture, and other capital assets.",
    },
    {
      question: "What are typical interest rates?",
      answer:
        "Interest rates vary based on equipment type, business credit, and loan terms, but are generally competitive.",
    },
    {
      question: "Can I finance equipment I already own?",
      answer: "In many cases, yes. We can refinance existing equipment to help improve your cash flow.",
    },
    {
      question: "How long are the repayment terms?",
      answer: "Terms typically range from 2 to 7 years depending on the equipment type and useful life.",
    },
  ]

  return (
    <>
      <Header />
      <ProductHero
        title="Equipment Financing"
        subtitle="Capital Equipment Solutions"
        description="Get the equipment your business needs to grow, with flexible financing terms based on the equipment's useful life."
        productType="equipment-financing"
      />
      <ProductFeatures features={features} title="Why Finance Equipment with Us" />
      <ProductHowItWorks steps={steps} />
      <ProductEligibility
        title="Who Qualifies?"
        description="Our equipment financing is designed for businesses looking to expand or upgrade their equipment. Here's what we require:"
        requirements={requirements}
      />
      <ProductFAQ faqs={faqs} />
      <ProductCTABand productType="equipment-financing" />
      <Footer />
    </>
  )
}
