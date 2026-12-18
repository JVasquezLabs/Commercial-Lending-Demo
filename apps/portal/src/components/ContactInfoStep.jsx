
import React from 'react';
import { Input } from '@commercial-lending-demo/ui/components/input';
import { Label } from '@commercial-lending-demo/ui/components/label';
import { Mail, Phone, Send, Loader2 } from 'lucide-react';
import { Button } from '@commercial-lending-demo/ui/components/button';

export default function ContactInfoStep({ formData, updateFormData, errors, onNext, qualifiedProducts, isProcessing }) {
  const formatPhoneDisplay = (phone) => {
    if (!phone) return '';
    const cleaned = phone.replace(/\D/g, '');
    if (cleaned.length === 10) {
      return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
    }
    return phone;
  };

  const handlePhoneChange = (e) => {
    const cleaned = e.target.value.replace(/\D/g, '');
    updateFormData('owner_phone', cleaned.slice(0, 10));
  };

  const qualifiedCount = qualifiedProducts?.filter((p) => p.qualified)?.length || 0;
  const isStepValid = formData.owner_first_name && formData.owner_last_name && formData.owner_email && formData.owner_phone && !errors.owner_email && !errors.owner_phone;


  return (
    <div className="space-y-8">
            <div className="text-center">
                <div className="w-16 h-16 bg-gradient-to-br from-green-100 to-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Send className="w-8 h-8 text-slate-700" />
                </div>
                <h2 className="text-2xl font-bold text-[#1B2E51] mb-2">You're Pre-Approved!</h2>
                <p className="text-slate-600 max-w-lg mx-auto">
                    {qualifiedCount > 0 ?
          `Great news! We found ${qualifiedCount} funding program${qualifiedCount > 1 ? 's' : ''} you qualify for. Please confirm where we should send your pre-approval details.` :
          "Please confirm your contact details so we can send you your pre-approval results."
          }
                </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6 max-w-2xl mx-auto">
                <div className="space-y-2">
                    <Label htmlFor="owner_first_name" className="text-sm font-medium text-slate-700">
                        First Name *
                    </Label>
                    <Input
            id="owner_first_name"
            value={formData.owner_first_name || ''}
            onChange={(e) => updateFormData('owner_first_name', e.target.value)}
            placeholder="John"
            className="h-12 border-slate-200 focus:border-blue-500" />

                </div>
                
                <div className="space-y-2">
                    <Label htmlFor="owner_last_name" className="text-sm font-medium text-slate-700">
                        Last Name *
                    </Label>
                    <Input
            id="owner_last_name"
            value={formData.owner_last_name || ''}
            onChange={(e) => updateFormData('owner_last_name', e.target.value)}
            placeholder="Smith"
            className="h-12 border-slate-200 focus:border-blue-500" />

                </div>
                
                <div className="space-y-2">
                    <Label htmlFor="owner_email" className="text-sm font-medium text-slate-700">
                        Email Address *
                    </Label>
                     <div className="relative">
                        <Mail className="absolute left-3 top-4 w-4 h-4 text-slate-400" />
                        <Input
              id="owner_email"
              type="email"
              value={formData.owner_email || ''}
              onChange={(e) => updateFormData('owner_email', e.target.value)}
              placeholder="you@example.com"
              className={`h-12 pl-10 border-slate-200 focus:border-blue-500 ${errors.owner_email ? 'border-red-500' : ''}`} />

                    </div>
                    {errors.owner_email && <p className="text-sm text-red-600 mt-1">{errors.owner_email}</p>}
                </div>

                <div className="space-y-2">
                    <Label htmlFor="owner_phone" className="text-sm font-medium text-slate-700">
                        Phone Number *
                    </Label>
                    <div className="relative">
                        <Phone className="absolute left-3 top-4 w-4 h-4 text-slate-400" />
                        <Input
              id="owner_phone"
              type="tel"
              value={formatPhoneDisplay(formData.owner_phone || '')}
              onChange={handlePhoneChange}
              placeholder="(555) 123-4567"
              className={`h-12 pl-10 border-slate-200 focus:border-blue-500 ${errors.owner_phone ? 'border-red-500' : ''}`} />

                    </div>
                    {errors.owner_phone && <p className="text-sm text-red-600 mt-1">{errors.owner_phone}</p>}
                </div>
                 <div className="md:col-span-2 text-center mt-4">
                     <Button
            onClick={onNext}
            disabled={!isStepValid || isProcessing}
            className="w-full max-w-xs mx-auto bg-[#3366CC] hover:bg-blue-700 text-[#F6F8FB] h-12 text-lg">

                        {isProcessing ?
            <>
                                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                                Pre-approval email is on its way
                            </> :

            "Show Me My Funding Options"
            }
                      </Button>
                </div>
            </div>
        </div>);

}
