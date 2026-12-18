import Header from "../components/header"
import Hero from "../components/hero"
import BenefitsBar from "../components/benefits-bar"
import ProductsOverview from "../components/products-overview"
import Steps from "../components/steps"
import CTABand from "../components/cta-band"
import Testimonials from "../components/testimonials"
import Footer from "../components/footer"

export default function Home() {
  return (
    <>
      <Header />
      <main>
        <Hero />
        <BenefitsBar />
        <ProductsOverview />
        <Steps />
        <CTABand />
        <Testimonials />
      </main>
      <Footer />
    </>
  )
}
