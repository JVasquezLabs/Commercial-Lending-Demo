
import React from 'react';
import { Button } from '@commercial-lending-demo/ui/components/button';
import { Card, CardContent, CardHeader, CardTitle } from '@commercial-lending-demo/ui/components/card';
import { Badge } from '@commercial-lending-demo/ui/components/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@commercial-lending-demo/ui/components/table';
import { CheckCircle, DollarSign, XCircle, Info } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@commercial-lending-demo/ui/components/tooltip';

// Helper to format currency
const formatCurrency = (amount) => {
    if (typeof amount !== 'number') return '';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
};

// Main component
export default function PreQualResultsStep({ qualifiedProducts, userFirstName, userLastName, userEmail }) {

    const isLoading = qualifiedProducts === null || qualifiedProducts === undefined;
    const qualifiedList = !isLoading && Array.isArray(qualifiedProducts) ? qualifiedProducts.filter(p => p.qualified) : [];

    // Based on the underwriter payload, FactorRateMin/Max are not directly available.
    const hasFactor = false;

    const meetingLink = `https://meetings.example.com/demo?firstName=${encodeURIComponent(userFirstName || '')}&lastName=${encodeURIComponent(userLastName || '')}&email=${encodeURIComponent(userEmail || '')}`;

    return (
        <div className="space-y-8">
            <div className="flex justify-center mb-6">
                <img src="/logo.svg" alt="Commercial Lending Demo logo" className="h-10 w-auto" />
            </div>

            <div className="text-center">
                <h2 className="text-3xl font-bold text-[#1B2E51] mb-2">Hello, {userFirstName}!</h2>
                {isLoading ? (
                    <p className="text-slate-600 text-lg">We're analyzing your pre-approval results. Please wait a moment...</p>
                ) : (
                    <p className="text-slate-600 text-lg">
                        {qualifiedList.length > 0 ? "Congratulations! Here are your pre-approved loan programs." : "We've processed your application results."}
                    </p>
                )}
            </div>

            <div className="text-center p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <p className="font-medium text-slate-700">Over 500 businesses have found funding with Commercial Lending Demo.</p>
            </div>

            {/* Results Display */}
            {isLoading ? (
                <Card className="bg-slate-50 border-slate-200">
                    <CardContent className="pt-6 text-center">
                        <svg className="animate-spin h-12 w-12 text-blue-500 mx-auto mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <h3 className="text-xl font-semibold text-[#1B2E51]">Analyzing Your Pre-Approval Results</h3>
                        <p className="text-slate-600 mt-2">
                            Please wait while we match you with the best loan programs based on your information.
                        </p>
                    </CardContent>
                </Card>
            ) : qualifiedList.length > 0 ? (
                <div className="space-y-4">
                    <Card className="w-full">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <CheckCircle className="w-5 h-5 text-green-600" />
                                Your Pre-Approved Loan Programs
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="overflow-x-auto">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead className="font-semibold">Description</TableHead>
                                            <TableHead className="font-semibold">Max. Approval Amount</TableHead>
                                            {hasFactor && <TableHead className="font-semibold">Factor Rate</TableHead>}
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {qualifiedList.map((product, index) => (
                                            <TableRow key={index} className="hover:bg-slate-50">
                                                <TableCell>
                                                    <div className="font-medium text-[#1B2E51]">
                                                        {product.product_name}
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex items-center gap-1">
                                                        <DollarSign className="w-4 h-4 text-green-600" />
                                                        <span className="font-medium">
                                                            {formatCurrency(product.MinApprovalCashRange)} - {formatCurrency(product.MaxApprovalCashRange)}
                                                        </span>
                                                    </div>
                                                </TableCell>
                                                {hasFactor && (
                                                    <TableCell>
                                                        {/* Factor Rate is not available in the sample underwriter response, displaying a placeholder */}
                                                        <span className="text-slate-400">—</span>
                                                    </TableCell>
                                                )}
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        </CardContent>
                    </Card>

                </div>
            ) : (
                <Card className="bg-slate-50 border-slate-200">
                    <CardContent className="pt-6 text-center">
                        <Info className="w-12 h-12 text-blue-500 mx-auto mb-4" />
                        <h3 className="text-xl font-semibold text-[#1B2E51]">We Need a Little More Information</h3>
                        <p className="text-slate-600 mt-2">
                            Based on the information provided, we couldn't automatically match you with a loan program.
                            Please submit your application, and one of our funding specialists will review it and reach out to discuss your options.
                        </p>
                    </CardContent>
                </Card>
            )}

            {/* Next Steps Section */}
            <div className="pt-8 border-t border-slate-200">
                <div className="text-center mb-6">
                    <h3 className="text-2xl font-bold text-[#1B2E51] mb-2">What Happens Next?</h3>
                    <p className="text-slate-600 text-lg max-w-2xl mx-auto">
                        Your application is complete! A funding specialist will review your information and contact you within 1-2 business days to discuss your options.
                    </p>
                </div>

                <Card className="bg-blue-50 border-blue-200">
                    <CardContent className="pt-6 text-center">
                        <h4 className="font-semibold text-blue-900 mb-2">Need funding sooner?</h4>
                        <p className="text-blue-800 mb-4">
                            Skip the wait and book a meeting directly with a funding specialist to discuss your needs right away.
                        </p>
                        <Button asChild className="bg-[#3366CC] hover:bg-blue-700 text-[#F6F8FB]">
                            <a href={meetingLink} target="_blank" rel="noopener noreferrer">
                                Book a Meeting Now
                            </a>
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
