import React, { useEffect, useMemo, useState, useRef } from 'react';
import { INDUSTRIES } from '@/components/data/industries';
import { submitLoanApplication } from '@/services/hubspot';
import { useToast } from '@commercial-lending-demo/ui/components/use-toast';
import { storeTokens } from '@/services/auth';
import { useNavigate } from 'react-router-dom';
import { Loader2, Phone, Mail, Building2 } from 'lucide-react';

const ENTITY_TYPES = [
  { value: 'LLC', label: 'LLC' },
  { value: 'Corporation', label: 'Corporation' },
  { value: 'Sole Proprietorship', label: 'Sole Proprietorship' },
  { value: 'Partnership', label: 'Partnership' },
  { value: 'Nonprofit', label: 'Nonprofit' },
  { value: 'Other', label: 'Other' }
];


const INITIAL_VALUES = {
  businessName: '',
  yearsInBusiness: '',
  entityType: '',
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  industry: '',
  avgMonthlyRevenue: ''
};

const REQUIRED_FIELDS = [
  'businessName',
  'yearsInBusiness',
  'entityType',
  'firstName',
  'lastName',
  'email',
  'phone',
  'industry',
  'avgMonthlyRevenue'
];

export default function ApplyPage() {
  useEffect(() => {
    if (typeof window !== 'undefined' && window.heap) {
      window.heap.track('Loan Application Viewed');
    }
  }, []);

  const portalBase = import.meta.env.BASE_URL || '/';
  const portalRoot = `${portalBase.endsWith('/') ? portalBase : `${portalBase}/`}portal`;

  const handleClientDashboard = () => {
    window.location.href = '/';
  };

  return (
    <div className="bg-[#FAFCFF] text-[#111827]">
      <header className="sticky top-0 z-50 bg-white border-b border-gray-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <div className="flex-shrink-0">
              <a href="https://example.com/" className="text-2xl font-bold" style={{ color: '#0F2A47' }}>
                Commercial Lending Demo
              </a>
            </div>

            {/* Desktop CTA Buttons */}
            <div className="hidden md:flex items-center gap-4">
              <a
                href={portalRoot}
                className="px-6 py-2 rounded-full font-semibold text-white hover:opacity-90 transition-opacity"
                style={{ backgroundColor: '#0F2A47' }}
              >
                Client Dashboard
              </a>
            </div>

            {/* Mobile Menu - Just show Client Dashboard on mobile */}
            <div className="md:hidden">
              <a
                href={portalRoot}
                className="px-4 py-2 rounded-full font-semibold text-white text-sm hover:opacity-90 transition-opacity"
                style={{ backgroundColor: '#0F2A47' }}
              >
                Dashboard
              </a>
            </div>
          </div>
        </div>
      </header>

      <section className="px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          {/* Headline - appears above form on mobile, on left on desktop */}
          <div className="lg:hidden mb-8">
            <h1 className="text-3xl font-bold mb-3" style={{ color: '#0F2A47' }}>
              Get Matched to the Right Loan
            </h1>
            <p className="text-xl font-semibold mb-4" style={{ color: '#3366CC' }}>
              Fast, Fair, Hassle-Free.
            </p>
            <p className="text-gray-700 mb-6">
              We'll help you find the best business funding options in under 3 minutes, without impacting your credit score.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
            {/* Right Column - Form (appears first on mobile) */}
            <div className="order-first lg:order-last bg-white rounded-2xl shadow-lg p-8 h-fit">
              <LoanForm />
            </div>

            {/* Left Column - Value Proposition (appears second on mobile) */}
            <div className="order-last lg:order-first flex flex-col justify-start">
              <div className="mb-8">
                <h1 className="hidden lg:block text-4xl sm:text-5xl font-bold mb-3" style={{ color: '#0F2A47' }}>
                  Get Matched to the Right Loan
                </h1>
                <p className="hidden lg:block text-xl font-semibold mb-6" style={{ color: '#3366CC' }}>
                  Fast, Fair, Hassle-Free.
                </p>
                <p className="text-lg mb-8" style={{ color: '#3366CC' }}>
                  We'll help you find the best business funding options in under 3 minutes, without impacting your credit score.
                </p>
              </div>

              <div className="space-y-6">
                <div className="flex gap-4">
                  <div className="flex-shrink-0">
                    <div className="flex items-center justify-center h-10 w-10 rounded-full" style={{ backgroundColor: '#E8EEFF' }}>
                      <svg className="h-6 w-6" style={{ color: '#3366CC' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                      </svg>
                    </div>
                  </div>
                  <div>
                    <h3 className="text-lg font-bold mb-1" style={{ color: '#0F2A47' }}>3 Quick Steps</h3>
                    <p className="text-gray-600">A simple, intuitive process.</p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="flex-shrink-0">
                    <div className="flex items-center justify-center h-10 w-10 rounded-full" style={{ backgroundColor: '#E8F5E9' }}>
                      <svg className="h-6 w-6" style={{ color: '#10B981' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                  </div>
                  <div>
                    <h3 className="text-lg font-bold mb-1" style={{ color: '#0F2A47' }}>No FICO Impact</h3>
                    <p className="text-gray-600">Check offers with no risk.</p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="flex-shrink-0">
                    <div className="flex items-center justify-center h-10 w-10 rounded-full" style={{ backgroundColor: '#F3E5F5' }}>
                      <svg className="h-6 w-6" style={{ color: '#7C3AED' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m7 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                  </div>
                  <div>
                    <h3 className="text-lg font-bold mb-1" style={{ color: '#0F2A47' }}>Personalized Offers</h3>
                    <p className="text-gray-600">Lenders compete for you.</p>
                  </div>
                </div>
              </div>

              <p className="mt-8 text-sm text-gray-600">No obligation. Completely free. We never share your data without permission.</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function LoanForm() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [values, setValues] = useState(INITIAL_VALUES);
  const [touched, setTouched] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaError, setCaptchaError] = useState('');
  const turnstileSiteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY;

  const errors = useMemo(() => {
    const nextErrors = {};

    if (!values.businessName.trim()) nextErrors.businessName = 'Business name is required.';

    const years = Number(values.yearsInBusiness);
    if (!values.yearsInBusiness) {
      nextErrors.yearsInBusiness = 'Years in business are required.';
    } else if (Number.isNaN(years) || years < 0 || years > 100) {
      nextErrors.yearsInBusiness = 'Enter a value between 0 and 100.';
    }

    if (!values.entityType) nextErrors.entityType = 'Select the entity type.';

    if (!values.firstName.trim()) nextErrors.firstName = 'First name is required.';
    if (!values.lastName.trim()) nextErrors.lastName = 'Last name is required.';

    if (!values.email) {
      nextErrors.email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
      nextErrors.email = 'Enter a valid email address.';
    }

    const phoneDigits = values.phone.replace(/\D/g, '');
    if (!values.phone) {
      nextErrors.phone = 'Phone number is required.';
    } else if (phoneDigits.length !== 10) {
      nextErrors.phone = 'Enter a 10-digit phone number.';
    }

    if (!values.industry) nextErrors.industry = 'Select an industry.';

    const revenue = Number(values.avgMonthlyRevenue);
    if (!values.avgMonthlyRevenue) {
      nextErrors.avgMonthlyRevenue = 'Average monthly revenue is required.';
    } else if (Number.isNaN(revenue) || revenue <= 0) {
      nextErrors.avgMonthlyRevenue = 'Enter a positive number.';
    }

    return nextErrors;
  }, [values]);

  const isValid = REQUIRED_FIELDS.every((field) => values[field]) && Object.keys(errors).length === 0;

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
  };

  const handleBlur = (event) => {
    const { name } = event.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setTouched(REQUIRED_FIELDS.reduce((acc, field) => ({ ...acc, [field]: true }), {}));

    if (!isValid) return;

    if (!turnstileSiteKey) {
      toast({
        title: 'Captcha unavailable',
        description: 'Turnstile is not configured. Please try again later.',
        variant: 'destructive'
      });
      return;
    }

    if (!captchaToken) {
      setCaptchaError('Please complete the verification step.');
      return;
    }

    setIsSubmitting(true);
    const borrowerEmail = values.email;

    try {
      const result = await submitLoanApplication({ ...values, captchaToken });
      const isExistingContact = Boolean(result?.contactExists);

      if (typeof window !== 'undefined' && window.heap) {
        window.heap.identify(values.email);
        window.heap.addUserProperties({
          name: `${values.firstName} ${values.lastName}`,
          company_name: values.businessName,
          phone: values.phone
        });
        window.heap.track('Loan Application Submitted', values);
      }

      if (isExistingContact) {
        toast({
          title: 'Account already exists',
          description: 'Please log into the borrower portal to continue your application.'
        });
        setTimeout(() => navigate('/portal'), 1200);
        return;
      }

      toast({
        title: 'Application received',
        description: 'Expect a specialist to reach out within one business day.'
      });

      if (!isExistingContact && result?.dealId) {
        localStorage.setItem('demoDealId', result.dealId);
      }
      localStorage.setItem('demoBorrowerEmail', borrowerEmail);

      setValues(INITIAL_VALUES);
      setTouched({});
      setCaptchaToken('');
      setCaptchaError('');

      if (result?.tokens) {
        storeTokens(result.tokens);
      }

      navigate('/portal');
      return;
    } catch (error) {
      toast({
        title: 'Submission failed',
        description: error.message || 'Something went wrong. Please try again.',
        variant: 'destructive'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      id="application"
      onSubmit={handleSubmit}
      className="rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-2xl sm:p-8"
    >
      <div className="mb-8">
        <p className="lg:hidden text-sm font-semibold text-[#3366CC] mb-2">Get Started</p>
        <h2 className="text-2xl font-bold text-[#1B2E51]">Complete this quick form</h2>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <InputField
          label="Business Name"
          name="businessName"
          value={values.businessName}
          onChange={handleChange}
          onBlur={handleBlur}
          error={touched.businessName && errors.businessName}
          placeholder="Your business name"
          icon={Building2}
        />

        <InputField
          label="Years in Business"
          name="yearsInBusiness"
          value={values.yearsInBusiness}
          onChange={handleChange}
          onBlur={handleBlur}
          error={touched.yearsInBusiness && errors.yearsInBusiness}
          placeholder="e.g., 3"
          type="number"
        />

        <SelectField
          label="Entity Type"
          name="entityType"
          value={values.entityType}
          onChange={handleChange}
          onBlur={handleBlur}
          error={touched.entityType && errors.entityType}
          options={ENTITY_TYPES}
          placeholder="Select entity type"
        />

        <SelectField
          label="Industry"
          name="industry"
          value={values.industry}
          onChange={handleChange}
          onBlur={handleBlur}
          error={touched.industry && errors.industry}
          options={INDUSTRIES}
          placeholder="Select industry"
        />

        <InputField
          label="First Name"
          name="firstName"
          value={values.firstName}
          onChange={handleChange}
          onBlur={handleBlur}
          error={touched.firstName && errors.firstName}
          placeholder="First name"
        />

        <InputField
          label="Last Name"
          name="lastName"
          value={values.lastName}
          onChange={handleChange}
          onBlur={handleBlur}
          error={touched.lastName && errors.lastName}
          placeholder="Last name"
        />

        <InputField
          label="Email"
          name="email"
          value={values.email}
          onChange={handleChange}
          onBlur={handleBlur}
          error={touched.email && errors.email}
          placeholder="you@email.com"
          type="email"
          icon={Mail}
        />

        <InputField
          label="Phone"
          name="phone"
          value={values.phone}
          onChange={handleChange}
          onBlur={handleBlur}
          error={touched.phone && errors.phone}
          placeholder="(555) 000-0000"
          icon={Phone}
        />

        <InputField
          label="Avg. Monthly Revenue (last 3 months)"
          name="avgMonthlyRevenue"
          value={values.avgMonthlyRevenue}
          onChange={handleChange}
          onBlur={handleBlur}
          error={touched.avgMonthlyRevenue && errors.avgMonthlyRevenue}
          placeholder="$50,000"
          type="number"
        />
      </div>

      <div className="mt-8">
        <TurnstileWidget
          siteKey={turnstileSiteKey}
          onVerify={(token) => {
            setCaptchaToken(token);
            setCaptchaError('');
          }}
          onExpire={() => {
            setCaptchaToken('');
          }}
          onError={() => {
            setCaptchaToken('');
            setCaptchaError('Verification failed. Please try again.');
          }}
        />
        {captchaError && <p className="mt-2 text-xs text-red-500">{captchaError}</p>}
      </div>

      <button
        type="submit"
        className="mt-8 flex w-full items-center justify-center rounded-full bg-[#3366CC] px-8 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-500/30 transition hover:bg-[#2852A6] disabled:cursor-not-allowed disabled:bg-[#A5B4FC]"
        disabled={!isValid || isSubmitting || !captchaToken}
      >
        {isSubmitting ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Submitting...
          </>
        ) : (
          'Get Started'
        )}
      </button>
      <p className="lg:hidden mt-3 text-center text-xs text-[#4B5563]">
        No obligation. Completely free. We never share your data without permission.
      </p>
    </form>
  );
}

function TurnstileWidget({ siteKey, onVerify, onExpire, onError }) {
  const containerRef = useRef(null);
  const widgetIdRef = useRef(null);
  const onVerifyRef = useRef(onVerify);
  const onExpireRef = useRef(onExpire);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    onVerifyRef.current = onVerify;
    onExpireRef.current = onExpire;
    onErrorRef.current = onError;
  }, [onVerify, onExpire, onError]);

  useEffect(() => {
    if (!siteKey || typeof window === 'undefined') return undefined;

    const renderWidget = () => {
      if (!containerRef.current || widgetIdRef.current !== null) return;
      widgetIdRef.current = window.turnstile.render(containerRef.current, {
        sitekey: siteKey,
        callback: (token) => onVerifyRef.current?.(token),
        'expired-callback': () => onExpireRef.current?.(),
        'error-callback': () => onErrorRef.current?.()
      });
    };

    if (window.turnstile) {
      renderWidget();
    } else {
      const scriptId = 'turnstile-script';
      let script = document.getElementById(scriptId);
      if (!script) {
        script = document.createElement('script');
        script.id = scriptId;
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        script.async = true;
        script.defer = true;
        document.body.appendChild(script);
      }
      script.addEventListener('load', renderWidget, { once: true });
    }

    return () => {
      if (window.turnstile && widgetIdRef.current !== null) {
        window.turnstile.remove(widgetIdRef.current);
        widgetIdRef.current = null;
      }
    };
  }, [siteKey]);

  if (!siteKey) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-700">
        Captcha is not configured.
      </div>
    );
  }

  return <div ref={containerRef} />;
}

function InputField({ label, name, value, onChange, onBlur, error, placeholder, type = 'text', icon: Icon }) {
  return (
    <label className="text-sm font-semibold text-[#1B2E51]">
      {label} *
      <div className="mt-2 flex items-center rounded-2xl border px-4 py-3 shadow-sm focus-within:border-[#3366CC] focus-within:ring-2 focus-within:ring-[#E8EEFF]">
        {Icon && <Icon className="mr-3 h-4 w-4 text-[#3366CC]" />}
        <input
          type={type}
          name={name}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          placeholder={placeholder}
          className="w-full border-none bg-transparent text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none"
        />
      </div>
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </label>
  );
}

function SelectField({ label, name, value, onChange, onBlur, error, options, placeholder }) {
  return (
    <label className="text-sm font-semibold text-[#1B2E51]">
      {label} *
      <div className="mt-2 rounded-2xl border px-4 py-3 shadow-sm focus-within:border-[#3366CC] focus-within:ring-2 focus-within:ring-[#E8EEFF]">
        <select
          name={name}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          className="w-full border-none bg-transparent text-sm text-[#111827] focus:outline-none"
        >
          <option value="">{placeholder}</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </label>
  );
}
