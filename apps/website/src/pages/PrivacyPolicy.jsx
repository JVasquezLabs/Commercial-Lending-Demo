import { Link } from "react-router-dom"

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="py-12 md:py-16" style={{ backgroundColor: "#0F2A47" }}>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link to="/" className="text-teal-300 hover:text-white transition mb-4 inline-block">
            ← Back to Home
          </Link>
          <h1 className="text-4xl md:text-5xl font-bold text-white mt-4">Privacy Policy</h1>
        </div>
      </div>

      {/* Content */}
      <div className="py-12 md:py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 prose prose-lg max-w-none">
          <p className="text-gray-600 mb-8">
            <strong>Last Updated:</strong> January 2025
          </p>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">1. Introduction</h2>
            <p className="text-gray-700 mb-4">
              Commercial Lending Demo ("the Company," "we," "us," or "our") is committed to protecting your privacy.
              This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you visit
              our website and use our services.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">2. Information We Collect</h2>
            <p className="text-gray-700 mb-4">
              We may collect information about you in a variety of ways. The information we may collect on the Site
              includes:
            </p>
            <ul className="list-disc list-inside text-gray-700 space-y-2 mb-4">
              <li>
                <strong>Personal Data:</strong> Name, email address, phone number, business information, and financial
                data you provide directly
              </li>
              <li>
                <strong>Usage Data:</strong> Pages visited, time spent on pages, clicks, referral sources, and device
                information
              </li>
              <li>
                <strong>Cookies and Tracking:</strong> Information collected through cookies, web beacons, and similar
                technologies
              </li>
              <li>
                <strong>Third-Party Data:</strong> Information from business partners, lenders, and service providers
              </li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">3. How We Use Your Information</h2>
            <p className="text-gray-700 mb-4">We use the information we collect for various purposes, including:</p>
            <ul className="list-disc list-inside text-gray-700 space-y-2 mb-4">
              <li>Providing and improving our services</li>
              <li>Processing your requests and applications</li>
              <li>Sending promotional communications (with your consent)</li>
              <li>Analyzing trends and user behavior</li>
              <li>Complying with legal obligations</li>
              <li>Preventing fraud and ensuring security</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">4. Sharing Your Information</h2>
            <p className="text-gray-700 mb-4">
              We may share your information with our network of lenders, service providers, and partners necessary to
              provide our services. We will not sell your personal information to third parties. We may disclose
              information when required by law or to protect our rights.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">5. Data Security</h2>
            <p className="text-gray-700 mb-4">
              We implement appropriate technical and organizational security measures to protect your information.
              However, no method of transmission over the internet is 100% secure. While we strive to protect your data,
              we cannot guarantee absolute security.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">6. Your Rights</h2>
            <p className="text-gray-700 mb-4">
              Depending on your location, you may have rights regarding your personal information, including:
            </p>
            <ul className="list-disc list-inside text-gray-700 space-y-2 mb-4">
              <li>Right to access your information</li>
              <li>Right to correct inaccurate information</li>
              <li>Right to request deletion of your information</li>
              <li>Right to opt-out of marketing communications</li>
              <li>Right to data portability</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">7. Cookies and Tracking Technologies</h2>
            <p className="text-gray-700 mb-4">
              We use cookies and similar tracking technologies to enhance your experience, analyze site usage, and for
              marketing purposes. You can control cookie settings through your browser preferences.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">8. Third-Party Links</h2>
            <p className="text-gray-700 mb-4">
              Our website may contain links to third-party websites. We are not responsible for the privacy practices of
              these external sites. We encourage you to review their privacy policies.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">9. Changes to This Privacy Policy</h2>
            <p className="text-gray-700 mb-4">
              We may update this Privacy Policy from time to time. We will notify you of any significant changes by
              posting the new policy on our website and updating the "Last Updated" date.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">10. Contact Us</h2>
            <p className="text-gray-700 mb-4">
              If you have questions about this Privacy Policy or our privacy practices, please contact us at:
            </p>
            <div className="bg-gray-100 p-4 rounded-lg text-gray-700">
              <p>
                <strong>Email:</strong>{" "}
                <a href="mailto:demo@example.com" className="text-teal-600 hover:text-teal-700">
                  demo@example.com
                </a>
              </p>
              <p>
                <strong>Website:</strong>{" "}
                <a href="https://example.com" className="text-teal-600 hover:text-teal-700">
                  example.com
                </a>
              </p>
            </div>
          </section>

          <section className="mt-12 p-6 bg-blue-50 rounded-lg border border-blue-200">
            <p className="text-sm text-gray-600">
              This Privacy Policy is incorporated into and is part of the Terms of Service. By accessing or using
              Commercial Lending Demo's services, you acknowledge that you have read, understood, and agree to be bound by this Privacy
              Policy.
            </p>
          </section>
        </div>
      </div>
    </div>
  )
}
