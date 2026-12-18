import Header from "../../components/header"
import Footer from "../../components/footer"
import ProductHero from "../../components/product-hero"
import ProductFeatures from "../../components/product-features"
import ProductHowItWorks from "../../components/product-how-it-works"
import ProductEligibility from "../../components/product-eligibility"
import ProductFAQ from "../../components/product-faq"
import ProductCTABand from "../../components/product-cta-band"
import { Wallet, Repeat, AlertCircle } from "lucide-react"

export default function LineOfCreditPage() {
  const features = [
    {
      title: "Only Pay for What You Use",
      description: "Access funds as needed and only pay interest on the amount you borrow.",
      icon: <Wallet size={32} />,
    },
    {
      title: "Revolving Credit",
      description: "As you repay, your credit becomes available again for future use.",
      icon: <Repeat size={32} />,
    },
    {
      title: "Financial Flexibility",
      description: "Perfect for managing seasonal cash flow fluctuations and unexpected expenses.",
      icon: <AlertCircle size={32} />,
    },
  ]

  const steps = [
    {
      number: 1,
      title: "Apply",
      description: "Submit a simple application with your business information and financial details.",
      icon: "📋",
    },
    {
      number: 2,
      title: "Get Approved",
      description: "Receive approval for your credit line within 24-48 hours.",
      icon: "✓",
    },
    {
      number: 3,
      title: "Access Funds",
      description: "Draw funds anytime you need them, however much you need.",
      icon: "💳",
    },
    {
      number: 4,
      title: "Repay Flexibly",
      description: "Make payments on your schedule. Unused credit remains available.",
      icon: "$",
    },
  ]

  const requirements = [
    "Business in operation for at least 12 months",
    "Minimum annual revenue of $75,000",
    "Valid business license and tax ID",
    "Business credit score of 575+",
    "Active business bank account with positive history",
  ]

  const faqs = [
    {
      question: "What's the difference between a line of credit and a loan?",
      answer:
        "With a line of credit, you only pay interest on what you use, and you can redraw available funds. A loan gives you a lump sum.",
    },
    {
      question: "How much can I borrow?",
      answer:
        "Credit limits typically range from $10,000 to $500,000, depending on your business financials and credit profile.",
    },
    {
      question: "Are there fees?",
      answer: "There may be a small annual maintenance fee, but you only pay interest on the balance you carry.",
    },
    {
      question: "How often can I draw funds?",
      answer:
        "You can draw and repay as often as needed during the draw period. It's designed to be flexible for your business.",
    },
  ]

  return (
    <>
      <Header />
      <ProductHero
        title="Business Line of Credit"
        subtitle="Flexible Credit Solutions"
        description="Access funds when you need them. Pay only for what you use with our revolving line of credit designed for businesses."
        productType="line-of-credit"
      />
      <ProductFeatures features={features} title="Benefits of a Business Line of Credit" />
      <ProductHowItWorks steps={steps} />
      <ProductEligibility
        title="Who Qualifies?"
        description="Our line of credit is perfect for established businesses needing flexible access to capital. Here's what we look for:"
        requirements={requirements}
      />
      <ProductFAQ faqs={faqs} />
      <ProductCTABand productType="line-of-credit" />
      <Footer />
    </>
  )
}
