
import React from 'react';
import { CheckCircle } from 'lucide-react';

const defaultSteps = [
{ id: 1, name: 'Business Info' },
{ id: 2, name: 'Financial Details' },
{ id: 3, name: 'Loan Requirements' },
{ id: 4, name: 'Contact Info' },
{ id: 5, name: 'Results' }];


export default function ProgressIndicator({ currentStep, steps = defaultSteps }) {
  return (
    <div className="w-full bg-white border-b border-slate-100 sticky top-0 z-10">
      <div className="max-w-4xl mx-auto px-6 py-6">
        <div className="flex items-center justify-between">
          {steps.map((step, index) =>
          <div key={step.id} className="flex items-center flex-1">
              <div className="flex flex-col items-center text-center">
                <div className="bg-[#3366CC] text-[#F6F8FB] w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-300 border-blue-600">






                  {currentStep > step.id ?
                <CheckCircle className="w-5 h-5" /> :

                <span className="text-sm font-medium">{step.id}</span>
                }
                </div>
                <div className="mt-2 hidden md:block">
                  <p className={`text-sm font-medium ${
                currentStep >= step.id ? 'text-slate-900' : 'text-slate-600'}`
                }>
                    {step.name}
                  </p>
                  {step.description && <p className="text-xs text-slate-500 mt-1">{step.description}</p>}
                </div>
              </div>
              {index < steps.length - 1 &&
            <div className={`flex-1 h-0.5 mx-4 transition-all duration-300 ${
            currentStep > step.id ? 'bg-blue-600' : 'bg-slate-200'}`
            } />
            }
            </div>
          )}
        </div>
      </div>
    </div>);

}