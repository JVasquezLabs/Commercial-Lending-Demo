import React from 'react';
import { Button } from '@commercial-lending-demo/ui/components/button';
import { ArrowRight, CheckCircle, Zap, ShieldCheck } from 'lucide-react';

export default function CoverPage({ onStart }) {
  return (
    <div className="relative text-center py-16 md:py-24 px-6 overflow-hidden bg-white rounded-2xl">
        {/* Background Image */}
        <div
        className="absolute inset-0 bg-cover bg-center z-0 opacity-10"
        style={{ backgroundImage: 'url(/cover-bg.svg)' }}>
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-white via-white/80 to-transparent z-10"></div>
        
        <div className="relative z-20">
            <img
          src="/logo.svg"
          alt="Commercial Lending Demo logo"
          className="h-10 w-auto mx-auto mb-8" />

            <h1 className="text-[#1B2E51] mb-6 font-extrabold md:text-5xl leading-tight">Get Matched to the Right Loan
Fast, Fair, Hassle-Free.
        </h1>
            <p className="text-[#3366CC] mb-10 mx-auto text-lg md:text-xl max-w-2xl">We'll help you find the best business funding options in under 3 minutes, without impacting your credit score.

        </p>

            <div className="flex justify-center mb-12">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 max-w-3xl">
                    <div className="flex flex-col items-center">
                        <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mb-3">
                            <Zap className="w-6 h-6 text-blue-600" />
                        </div>
                        <p className="font-semibold text-[#1B2E51]">3 Quick Steps</p>
                        <p className="text-sm text-slate-500">A simple, intuitive process.</p>
                    </div>
                    <div className="flex flex-col items-center">
                        <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mb-3">
                            <CheckCircle className="w-6 h-6 text-green-600" />
                        </div>
                        <p className="font-semibold text-[#1B2E51]">No FICO Impact</p>
                         <p className="text-sm text-slate-500">Check offers with no risk.</p>
                    </div>
                    <div className="flex flex-col items-center">
                       <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mb-3">
                            <ShieldCheck className="w-6 h-6 text-slate-600" />
                        </div>
                        <p className="font-semibold text-[#1B2E51]">Personalized Offers</p>
                         <p className="text-sm text-slate-500">Lenders compete for you.</p>
                    </div>
                </div>
            </div>

            <Button
          size="lg"
          onClick={onStart} className="bg-[#3366CC] text-[#F6F8FB] px-8 text-lg font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 hover:bg-blue-700 h-14 rounded-lg shadow-lg hover:shadow-xl transition-all">


                Start Application
                <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
            
            <p className="mt-4 text-sm text-slate-500">No obligation. Completely free.</p>
        </div>
    </div>);

}