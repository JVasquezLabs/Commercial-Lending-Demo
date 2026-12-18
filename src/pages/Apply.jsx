import React, { useEffect, useMemo, useState } from 'react';
import { INDUSTRIES } from '@/components/data/industries';
import { submitLoanApplication } from '@/services/hubspot';
import { useToast } from '@/components/ui/use-toast';
import { login } from '@/services/auth';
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

  return (
    <div className="bg-[#FAFCFF] text-[#111827]">
      <section className="px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl">
          <LoanForm />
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

    setIsSubmitting(true);
    const borrowerEmail = values.email;

    try {
      const result = await submitLoanApplication(values);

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

      toast({
        title: 'Application received',
        description: isExistingContact
          ? 'We added a new funding request to your account. Please log into the borrower portal to continue.'
          : 'Expect a specialist to reach out within one business day.'
      });

      if (!isExistingContact && result?.dealId) {
        localStorage.setItem('demoDealId', result.dealId);
      }
      if (!isExistingContact) {
        localStorage.setItem('demoBorrowerEmail', borrowerEmail);
      }

      setValues(INITIAL_VALUES);
      setTouched({});

      if (!isExistingContact) {
        try {
          await login({ email: borrowerEmail });
          navigate('/portal');
          return;
        } catch (loginError) {
          console.error('Auto login failed:', loginError);
        }
      }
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
      <div className="mb-8 text-center">
        <p className="text-sm font-semibold uppercase tracking-wide text-[#3366CC]">
          Business Application
        </p>
        <h2 className="mt-2 text-3xl font-bold text-[#1B2E51]">Complete this quick form</h2>
        <p className="mt-2 text-sm text-[#4B5563]">Most applicants finish in under 2 minutes.</p>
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

      <button
        type="submit"
        className="mt-8 flex w-full items-center justify-center rounded-full bg-[#3366CC] px-8 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-500/30 transition hover:bg-[#2852A6] disabled:cursor-not-allowed disabled:bg-[#A5B4FC]"
        disabled={!isValid || isSubmitting}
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
      <p className="mt-3 text-center text-xs text-[#4B5563]">
        No obligation. Completely free. We never share your data without permission.
      </p>
    </form>
  );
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
