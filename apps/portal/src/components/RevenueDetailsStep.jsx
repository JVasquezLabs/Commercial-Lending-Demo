
import React from 'react';
import { Input } from '@commercial-lending-demo/ui/components/input';
import { Label } from '@commercial-lending-demo/ui/components/label';
import { Table, TableBody, TableCell, TableHeader, TableHead, TableRow } from '@commercial-lending-demo/ui/components/table';
import { DollarSign } from 'lucide-react';

export default function RevenueDetailsStep({ formData, updateFormData }) {
  const [revenues, setRevenues] = React.useState({
    month1: formData.month1_revenue || '',
    month2: formData.month2_revenue || '',
    month3: formData.month3_revenue || '',
  });

  const getMonthNames = () => {
    const now = new Date();
    const months = [];
    for (let i = 1; i <= 3; i++) {
      // Get previous months correctly, handling year changes
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push(date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }));
    }
    return months;
  };
  const monthNames = getMonthNames();

  React.useEffect(() => {
    const rev1 = parseFloat(revenues.month1) || 0;
    const rev2 = parseFloat(revenues.month2) || 0;
    const rev3 = parseFloat(revenues.month3) || 0;

    const totalRevenue = rev1 + rev2 + rev3;
    const average = totalRevenue > 0 ? totalRevenue / 3 : 0;

    updateFormData('monthly_revenue', average);
    updateFormData('annual_revenue', average * 12);
    // Persist individual months as well
    updateFormData('month1_revenue', rev1);
    updateFormData('month2_revenue', rev2);
    updateFormData('month3_revenue', rev3);
  }, [revenues, updateFormData]);

  const handleRevenueChange = (month, value) => {
    const numericValue = value.replace(/[^0-9.]/g, '');
    setRevenues(prev => ({ ...prev, [month]: numericValue }));
  };

  const formatCurrency = (value) => {
    if (!value && value !== 0) return '$0';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };
  
  const formatInputCurrency = (value) => {
    if (!value) return '';
    // Convert to string first to avoid the .replace error
    const stringValue = String(value);
    // This will format a string like "45000" to "45,000"
    // It will also handle non-numeric input gracefully by trying to parse it
    const numericValue = parseFloat(stringValue.replace(/[^0-9.]/g, ''));
    if (isNaN(numericValue)) return '';
    return new Intl.NumberFormat('en-US').format(numericValue);
  };

  return (
    <div className="space-y-8">
      <div className="text-center">
        <div className="w-16 h-16 bg-gradient-to-br from-blue-100 to-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <DollarSign className="w-8 h-8 text-slate-700" />
        </div>
        <h2 className="text-2xl font-bold text-[#1B2E51] mb-2">Recent Business Revenue</h2>
        <p className="text-slate-600">Please provide your gross revenue for the last three full months.</p>
      </div>

      <div className="bg-slate-50 p-6 rounded-lg border border-slate-200">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="font-semibold text-slate-700">Month</TableHead>
              {monthNames.map(name => (
                <TableHead key={name} className="font-semibold text-slate-700 text-right">{name}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell className="font-medium text-[#1B2E51]">Gross Revenue *</TableCell>
              <TableCell>
                <Input
                  value={formatInputCurrency(revenues.month1)}
                  onChange={(e) => handleRevenueChange('month1', e.target.value)}
                  placeholder="e.g. 45,000"
                  className="h-12 border-slate-200 focus:border-blue-500 text-right"
                  inputMode="numeric"
                />
              </TableCell>
              <TableCell>
                <Input
                  value={formatInputCurrency(revenues.month2)}
                  onChange={(e) => handleRevenueChange('month2', e.target.value)}
                  placeholder="e.g. 42,000"
                  className="h-12 border-slate-200 focus:border-blue-500 text-right"
                  inputMode="numeric"
                />
              </TableCell>
              <TableCell>
                <Input
                  value={formatInputCurrency(revenues.month3)}
                  onChange={(e) => handleRevenueChange('month3', e.target.value)}
                  placeholder="e.g. 48,000"
                  className="h-12 border-slate-200 focus:border-blue-500 text-right"
                  inputMode="numeric"
                />
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
        
        <div className="grid md:grid-cols-2 gap-4 pt-6 border-t border-slate-200 mt-6">
          <div>
            <p className="text-sm text-slate-500">Avg. Monthly Revenue</p>
            <p className="font-semibold text-2xl text-blue-600">{formatCurrency(formData.monthly_revenue)}</p>
          </div>
          <div>
            <p className="text-sm text-slate-500">Est. Annual Revenue</p>
            <p className="font-semibold text-2xl text-blue-600">{formatCurrency(formData.annual_revenue)}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
