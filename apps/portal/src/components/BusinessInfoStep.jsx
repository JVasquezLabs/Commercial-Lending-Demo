
import React from 'react';
import { Input } from '@commercial-lending-demo/ui/components/input';
import { Label } from '@commercial-lending-demo/ui/components/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@commercial-lending-demo/ui/components/select';
import { Building2 } from 'lucide-react';
import { INDUSTRIES } from './data/industries';

export default function BusinessInfoStep({ formData, updateFormData }) {
  return (
    <div className="space-y-8">
      <div className="text-center">
        <div className="w-16 h-16 bg-gradient-to-br from-blue-100 to-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <Building2 className="w-8 h-8 text-slate-700" />
        </div>
        <h2 className="text-2xl font-bold text-[#1B2E51] mb-2">Tell us about your business</h2>
        <p className="text-slate-600">We'll use this information to find the best loan options for you</p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="business_name" className="text-sm font-medium text-slate-700">
            Business Legal Name *
          </Label>
          <Input
            id="business_name"
            value={formData.business_name || ''}
            onChange={(e) => updateFormData('business_name', e.target.value)}
            placeholder="Enter your business legal name"
            className="h-12 border-slate-200 focus:border-blue-500"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="business_type" className="text-sm font-medium text-slate-700">
            Business Type *
          </Label>
          <Select value={formData.business_type || ''} onValueChange={(value) => updateFormData('business_type', value)}>
            <SelectTrigger className="h-12 border-slate-200 focus:border-blue-500">
              <SelectValue placeholder="Select business type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="LLC">LLC</SelectItem>
              <SelectItem value="Corporation">Corporation</SelectItem>
              <SelectItem value="Partnership">Partnership</SelectItem>
              <SelectItem value="Sole Proprietorship">Sole Proprietorship</SelectItem>
              <SelectItem value="Other">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="industry" className="text-sm font-medium text-slate-700">
            Industry *
          </Label>
           <Select value={formData.industry || ''} onValueChange={(value) => updateFormData('industry', value)}>
            <SelectTrigger className="h-12 border-slate-200 focus:border-blue-500">
              <SelectValue placeholder="Select industry" />
            </SelectTrigger>
            <SelectContent>
              {INDUSTRIES.map((industry) => (
                <SelectItem key={industry.value} value={industry.value}>
                  {industry.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}
