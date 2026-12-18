
import React from 'react';
import { Input } from '@commercial-lending-demo/ui/components/input';
import { Label } from '@commercial-lending-demo/ui/components/label';
import { Textarea } from '@commercial-lending-demo/ui/components/textarea';
import { DollarSign, TrendingUp, PieChart, Info, Calendar } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@commercial-lending-demo/ui/components/tooltip';

export default function FinancialDetailsStep({ formData, updateFormData, errors }) {
  const formatEIN = (value) => {
    const numericOnly = value.replace(/[^0-9]/g, '');
    const limited = numericOnly.slice(0, 9);
    if (limited.length >= 3) {
      return `${limited.slice(0, 2)}-${limited.slice(2)}`;
    }
    return limited;
  };

  const handleEINChange = (e) => {
    const formatted = formatEIN(e.target.value);
    updateFormData('ein', formatted);
  };

  const handleCreditScoreChange = (e) => {
    const value = e.target.value.replace(/[^0-9]/g, '');
    if (value === '') {
      updateFormData('credit_score', '');
      return;
    }
    const numericValue = parseInt(value, 10);
    const cappedValue = Math.min(numericValue, 850);
    updateFormData('credit_score', cappedValue);
  };

  const handleAmountChange = (e) => {
    const value = e.target.value.replace(/[^0-9]/g, '');
    const numericValue = value ? parseInt(value, 10) : '';
    updateFormData('loan_amount', numericValue);
  };

  const formatCurrency = (value) => {
    if (!value) return '';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value);
  };

  return (
    <div className="space-y-8">
      <div className="text-center">
        <div className="w-16 h-16 bg-gradient-to-br from-blue-100 to-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <TrendingUp className="w-8 h-8 text-slate-700" />
        </div>
        <h2 className="text-2xl font-bold text-[#1B2E51] mb-2">Financials & Funding Details</h2>
        <p className="text-slate-600">Help us understand your financial health and funding needs.</p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <Label htmlFor="years_in_business" className="text-sm font-medium text-slate-700">
            Years in Business *
          </Label>
          <div className="relative">
            <Calendar className="absolute left-3 top-4 w-4 h-4 text-slate-400" />
            <Input
              id="years_in_business"
              type="number"
              step="0.1"
              min="0"
              value={formData.years_in_business || ''}
              onChange={(e) => updateFormData('years_in_business', parseFloat(e.target.value))}
              placeholder="e.g., 2.5"
              className="h-12 pl-10 border-slate-200 focus:border-blue-500" />

          </div>
        </div>

        <div className="space-y-2">
            <div className="flex items-center gap-2">
                <Label htmlFor="credit_score" className="text-sm font-medium text-slate-700">
                    Personal Credit Score *
                </Label>
                <TooltipProvider>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Info className="w-4 h-4 text-slate-400 cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent>
                            <p>An estimate is fine. This will not affect your credit score.</p>
                        </TooltipContent>
                    </Tooltip>
                </TooltipProvider>
            </div>
            <div className="relative">
                <PieChart className="absolute left-3 top-4 w-4 h-4 text-slate-400" />
                <Input
              id="credit_score"
              type="text"
              inputMode="numeric"
              min="350"
              max="850"
              value={formData.credit_score || ''}
              onChange={handleCreditScoreChange}
              placeholder="350-850"
              className="h-12 pl-10 border-slate-200 focus:border-blue-500" />

            </div>
        </div>
        
        <div className="space-y-2">
          <div className="flex items-center gap-2">
              <Label htmlFor="ein" className="text-sm font-medium text-slate-700">
                EIN (Employer ID Number)
              </Label>
              <TooltipProvider>
                  <Tooltip>
                      <TooltipTrigger asChild>
                          <Info className="w-4 h-4 text-slate-400 cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent>
                          <p>Your 9-digit Employer ID Number (e.g., 12-3456789).</p>
                      </TooltipContent>
                  </Tooltip>
              </TooltipProvider>
          </div>
          <Input
            id="ein"
            value={formData.ein || ''}
            onChange={handleEINChange}
            placeholder="12-3456789"
            className={`h-12 border-slate-200 focus:border-blue-500 ${errors.ein ? 'border-red-500' : ''}`} />

          {errors.ein && <p className="text-sm text-red-600 mt-1">{errors.ein}</p>}
        </div>

        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="loan_amount" className="text-sm font-medium text-slate-700">
            Requested Loan Amount *
          </Label>
          <div className="relative">
            <DollarSign className="absolute left-3 top-4 w-4 h-4 text-slate-400" />
            <Input
              id="loan_amount"
              type="text"
              inputMode="numeric"
              min="1000"
              value={
              formData.loan_amount ?
              new Intl.NumberFormat('en-US').format(formData.loan_amount) :
              ''
              }
              onChange={handleAmountChange}
              placeholder="100,000"
              className="h-12 pl-10 border-slate-200 focus:border-blue-500 text-lg" />

          </div>
           {formData.loan_amount &&
          <p className="text-sm text-slate-500">{formatCurrency(formData.loan_amount)} requested</p>
          }
        </div>

        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="loan_purpose" className="peer-disabled:cursor-not-allowed peer-disabled:opacity-70 text-sm font-medium text-slate-700">How will this funding help your business grow? *

          </Label>
          <Textarea
            id="loan_purpose"
            value={formData.loan_purpose || ''}
            onChange={(e) => updateFormData('loan_purpose', e.target.value)}
            placeholder="Describe how you plan to use the loan funds (e.g., equipment purchase, working capital, expansion, inventory)"
            className="min-h-24 border-slate-200 focus:border-blue-500" />

        </div>
      </div>
    </div>);

}
