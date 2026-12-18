import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Shield, Zap, BadgeCheck, Sparkles } from 'lucide-react';

const BENEFITS = [
  { icon: Zap, title: 'Fast decisions', desc: 'Apply in under 3 minutes.' },
  { icon: Shield, title: 'No FICO impact', desc: 'Soft inquiry only.' },
  { icon: Sparkles, title: 'Personalized offers', desc: 'Match with lenders.' },
  { icon: BadgeCheck, title: 'Flexible funding', desc: 'Term loans & lines.' }
];

export default function IntroPage() {
  useEffect(() => {
    if (typeof window !== 'undefined' && window.heap) {
      window.heap.track('Loan Intro Viewed');
    }
  }, []);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAFCFF] px-4 text-center text-[#1B2E51]">
      <div className="w-full max-w-3xl rounded-3xl border border-[#E5E7EB] bg-white px-6 py-14 shadow-xl shadow-blue-100 sm:px-10">
        <div className="mx-auto mb-6 flex h-12 w-12 items-center justify-center rounded-full bg-[#1B2E51] text-xl font-bold text-white">
          K
        </div>
        <h1 className="text-4xl font-bold leading-tight sm:text-5xl">
          Get Matched to the Right Loan <br /> Fast, Fair, Hassle-Free.
        </h1>
        <p className="mt-4 text-lg text-[#4B5563]">
          We’ll help you find the best business funding options in under 3 minutes, without impacting your credit score.
        </p>

        <div className="mt-10 flex flex-col gap-8 rounded-3xl border border-[#E5E7EB] bg-[#F6F9FF] p-8 text-left">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#3366CC]">Need-to-know</p>
            <h2 className="mt-3 text-2xl font-semibold text-[#1B2E51]">What to expect after you submit</h2>
            <ul className="mt-4 space-y-2 text-sm text-[#1B2E51]">
              <li>• A funding specialist reviews your info within one business day.</li>
              <li>• We introduce the best-fit lender via email and phone.</li>
              <li>• You’ll receive a short checklist to keep underwriting on track.</li>
              <li>• Funding decisions often arrive in as little as 24 hours.</li>
            </ul>
          </div>
          <div className="rounded-2xl border border-[#CBD5F5] bg-white p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#3366CC]">
              Why businesses choose Commercial Lending Demo
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {BENEFITS.map((benefit) => (
                <div key={benefit.title} className="flex items-start gap-3">
                  <div className="rounded-full bg-[#EEF2FF] p-2 text-[#3366CC]">
                    <benefit.icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#1B2E51]">{benefit.title}</p>
                    <p className="text-xs text-[#4B5563]">{benefit.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center gap-2">
          <Link
            to="/apply"
            className="inline-flex items-center justify-center rounded-full bg-[#3366CC] px-8 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-500/30 transition hover:bg-[#2852A6]"
          >
            Start Application
            <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
          <p className="text-xs text-[#4B5563]">No obligation. Completely free.</p>
        </div>
      </div>
    </div>
  );
}
