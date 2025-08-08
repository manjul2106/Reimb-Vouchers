import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Save, X } from 'lucide-react';
import { supabase, DebitHead, Voucher, isSupabaseConfigured } from '../lib/supabase';
import { getCurrentFinancialYear, getFinancialYearFromDate, isDateInCurrentOrPastFY } from '../lib/financialYear';
import { formatIndianCurrency } from '../lib/numberToWords';
import EmployeeSelect from './EmployeeSelect';

interface VoucherFormProps {
  voucher?: Voucher;
  onSave: (voucher: Voucher) => void;
  onCancel: () => void;
}

export default function VoucherForm({ voucher, onSave, onCancel }: VoucherFormProps) {
  const [formData, setFormData] = useState({
    date: voucher?.date || new Date().toISOString().split('T')[0],
    creditEntity: voucher?.credit_entity || '',
    creditEntityName: '',
    debitHeads: voucher?.debit_heads || [{ head: '', amount: 0 }] as DebitHead[],
    preparedBy: voucher?.prepared_by || '',
    approvedBy: voucher?.approved_by || '',
  });
  
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Check if Supabase is configured
  if (!isSupabaseConfigured()) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-6 max-w-4xl mx-auto">
        <div className="text-center py-12">
          <div className="text-red-600 mb-4">
            <h3 className="text-lg font-semibold">Database Not Connected</h3>
            <p className="text-sm mt-2">Please click "Connect to Supabase" in the top right to set up your database.</p>
          </div>
          <button
            onClick={onCancel}
            className="px-6 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  useEffect(() => {
    if (voucher?.employee) {
      setFormData(prev => ({
        ...prev,
        creditEntityName: voucher.employee!.name
      }));
    }
  }, [voucher]);

  const totalAmount = formData.debitHeads.reduce((sum, head) => sum + (head.amount || 0), 0);

  const generateVoucherNumber = async (date: string): Promise<string> => {
    const financialYear = getFinancialYearFromDate(new Date(date));
    
    // Get the highest serial number for this financial year
    const { data, error } = await supabase
      .from('vouchers')
      .select('serial_number')
      .eq('financial_year', financialYear)
      .order('serial_number', { ascending: false })
      .limit(1);

    if (error) throw error;

    const nextSerial = (data?.[0]?.serial_number || 0) + 1;
    return `RV/${financialYear}/${nextSerial.toString().padStart(3, '0')}`;
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.date) {
      newErrors.date = 'Date is required';
    } else if (!isDateInCurrentOrPastFY(new Date(formData.date))) {
      newErrors.date = 'Date must be within current or past financial years';
    }

    if (!formData.creditEntity) {
      newErrors.creditEntity = 'Employee selection is required';
    }

    formData.debitHeads.forEach((head, index) => {
      if (!head.head.trim()) {
        newErrors[`debitHead_${index}_head`] = 'Debit head is required';
      }
      if (head.amount <= 0) {
        newErrors[`debitHead_${index}_amount`] = 'Amount must be greater than 0';
      }
    });

    if (formData.debitHeads.every(head => !head.head.trim())) {
      newErrors.debitHeads = 'At least one debit head is required';
    }

    if (totalAmount <= 0) {
      newErrors.totalAmount = 'Total amount must be greater than 0';
    }

    // Optional: Warning for high amounts (configurable threshold)
    const threshold = 50000; // ₹50,000
    if (totalAmount > threshold) {
      newErrors.threshold = `Warning: Amount exceeds ₹${threshold.toLocaleString('en-IN')}`;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).filter(key => key !== 'threshold').length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    setLoading(true);
    
    try {
      let voucherData;
      
      if (voucher) {
        // Update existing voucher
        const { data, error } = await supabase
          .from('vouchers')
          .update({
            date: formData.date,
            credit_entity: formData.creditEntity,
            debit_heads: formData.debitHeads,
            prepared_by: formData.preparedBy || null,
            approved_by: formData.approvedBy || null,
            total_amount: totalAmount,
            updated_at: new Date().toISOString()
          })
          .eq('id', voucher.id)
          .select(`
            *,
            employee:credit_entity(id, name, email)
          `)
          .single();

        if (error) throw error;
        voucherData = data;
      } else {
        // Create new voucher
        const voucherNo = await generateVoucherNumber(formData.date);
        const financialYear = getFinancialYearFromDate(new Date(formData.date));
        
        // Get serial number from voucher number
        const serialNumber = parseInt(voucherNo.split('/')[2]);

        const { data, error } = await supabase
          .from('vouchers')
          .insert({
            voucher_no: voucherNo,
            date: formData.date,
            credit_entity: formData.creditEntity,
            debit_heads: formData.debitHeads,
            prepared_by: formData.preparedBy || null,
            approved_by: formData.approvedBy || null,
            total_amount: totalAmount,
            financial_year: financialYear,
            serial_number: serialNumber
          })
          .select(`
            *,
            employee:credit_entity(id, name, email)
          `)
          .single();

        if (error) throw error;
        voucherData = data;
      }

      onSave(voucherData);
    } catch (error) {
      console.error('Error saving voucher:', error);
      alert('Error saving voucher. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const addDebitHead = () => {
    setFormData(prev => ({
      ...prev,
      debitHeads: [...prev.debitHeads, { head: '', amount: 0 }]
    }));
  };

  const removeDebitHead = (index: number) => {
    if (formData.debitHeads.length > 1) {
      setFormData(prev => ({
        ...prev,
        debitHeads: prev.debitHeads.filter((_, i) => i !== index)
      }));
    }
  };

  const updateDebitHead = (index: number, field: keyof DebitHead, value: string | number) => {
    setFormData(prev => ({
      ...prev,
      debitHeads: prev.debitHeads.map((head, i) => 
        i === index ? { ...head, [field]: value } : head
      )
    }));
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">
          {voucher ? 'Edit Voucher' : 'Create New Voucher'}
        </h2>
        <button
          onClick={onCancel}
          className="p-2 text-gray-500 hover:text-gray-700"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label htmlFor="date" className="block text-sm font-medium text-gray-700 mb-2">
              Voucher Date *
            </label>
            <input
              type="date"
              id="date"
              value={formData.date}
              onChange={(e) => setFormData(prev => ({ ...prev, date: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              required
            />
            {errors.date && <p className="mt-1 text-sm text-red-600">{errors.date}</p>}
          </div>

          <div>
            <label htmlFor="creditEntity" className="block text-sm font-medium text-gray-700 mb-2">
              Credit Entity (Employee) *
            </label>
            <EmployeeSelect
              value={formData.creditEntity}
              onChange={(id, name) => {
                setFormData(prev => ({
                  ...prev,
                  creditEntity: id,
                  creditEntityName: name
                }));
              }}
            />
            {errors.creditEntity && <p className="mt-1 text-sm text-red-600">{errors.creditEntity}</p>}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">Debit Heads</h3>
            <button
              type="button"
              onClick={addDebitHead}
              className="flex items-center gap-2 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              <Plus className="w-4 h-4" />
              Add Debit Head
            </button>
          </div>

          <div className="space-y-3">
            {formData.debitHeads.map((head, index) => (
              <div key={index} className="flex gap-3 items-start">
                <div className="flex-1">
                  <input
                    type="text"
                    value={head.head}
                    onChange={(e) => updateDebitHead(index, 'head', e.target.value)}
                    placeholder="Debit Head (e.g., Travel Expense, Office Supplies)"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    required
                  />
                  {errors[`debitHead_${index}_head`] && (
                    <p className="mt-1 text-sm text-red-600">{errors[`debitHead_${index}_head`]}</p>
                  )}
                </div>
                <div className="w-40">
                  <input
                    type="number"
                    value={head.amount || ''}
                    onChange={(e) => updateDebitHead(index, 'amount', parseFloat(e.target.value) || 0)}
                    placeholder="Amount"
                    step="0.01"
                    min="0"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    required
                  />
                  {errors[`debitHead_${index}_amount`] && (
                    <p className="mt-1 text-sm text-red-600">{errors[`debitHead_${index}_amount`]}</p>
                  )}
                </div>
                {formData.debitHeads.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeDebitHead(index)}
                    className="p-2 text-red-600 hover:text-red-800"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
          {errors.debitHeads && <p className="mt-1 text-sm text-red-600">{errors.debitHeads}</p>}
        </div>

        <div className="bg-gray-50 p-4 rounded-lg">
          <div className="text-lg font-semibold text-gray-900">
            Total Amount: {formatIndianCurrency(totalAmount)}
          </div>
          {errors.threshold && (
            <p className="mt-1 text-sm text-orange-600">{errors.threshold}</p>
          )}
          {errors.totalAmount && (
            <p className="mt-1 text-sm text-red-600">{errors.totalAmount}</p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label htmlFor="preparedBy" className="block text-sm font-medium text-gray-700 mb-2">
              Prepared By
            </label>
            <input
              type="text"
              id="preparedBy"
              value={formData.preparedBy}
              onChange={(e) => setFormData(prev => ({ ...prev, preparedBy: e.target.value }))}
              placeholder="Name of person who prepared this voucher"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          <div>
            <label htmlFor="approvedBy" className="block text-sm font-medium text-gray-700 mb-2">
              Approved By
            </label>
            <input
              type="text"
              id="approvedBy"
              value={formData.approvedBy}
              onChange={(e) => setFormData(prev => ({ ...prev, approvedBy: e.target.value }))}
              placeholder="Name of person who approved this voucher"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>

        <div className="flex gap-4 pt-6">
          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-2 px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {loading ? 'Saving...' : (voucher ? 'Update Voucher' : 'Create Voucher')}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="px-6 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}