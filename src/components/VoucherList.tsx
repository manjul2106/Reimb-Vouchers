import React, { useState, useEffect } from 'react';
import { Edit, Trash2, Eye, Download, Calendar, User, Filter, X } from 'lucide-react';
import { supabase, Voucher, Employee, isSupabaseConfigured } from '../lib/supabase';
import { formatIndianCurrency } from '../lib/numberToWords';
import { format } from 'date-fns';

interface VoucherListProps {
  onEdit: (voucher: Voucher) => void;
  onView: (voucher: Voucher) => void;
  onExportPDF: (vouchers: Voucher[]) => void;
  onExportCSV: (vouchers: Voucher[]) => void;
  onExportDebitHeadEmployeeCSV: (vouchers: Voucher[]) => void;
  refreshTrigger: number;
}

interface Filters {
  startDate: string;
  endDate: string;
  employeeId: string;
  voucherNo: string;
}

export default function VoucherList({ 
  onEdit, 
  onView, 
  onExportPDF, 
  onExportCSV, 
  onExportDebitHeadEmployeeCSV,
  refreshTrigger 
}: VoucherListProps) {
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [filteredVouchers, setFilteredVouchers] = useState<Voucher[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedVouchers, setSelectedVouchers] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<Filters>({
    startDate: '',
    endDate: '',
    employeeId: '',
    voucherNo: ''
  });

  useEffect(() => {
    fetchVouchers();
    fetchEmployees();
  }, [refreshTrigger]);

  useEffect(() => {
    applyFilters();
  }, [vouchers, filters]);

  const fetchVouchers = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('vouchers')
        .select(`
          *,
          employee:credit_entity(id, name, email)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setVouchers(data || []);
    } catch (error) {
      console.error('Error fetching vouchers:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchEmployees = async () => {
    try {
      const { data, error } = await supabase
        .from('employees')
        .select('*')
        .order('name');

      if (error) throw error;
      setEmployees(data || []);
    } catch (error) {
      console.error('Error fetching employees:', error);
    }
  };

  const applyFilters = () => {
    let filtered = [...vouchers];

    if (filters.startDate) {
      filtered = filtered.filter(v => v.date >= filters.startDate);
    }

    if (filters.endDate) {
      filtered = filtered.filter(v => v.date <= filters.endDate);
    }

    if (filters.employeeId) {
      filtered = filtered.filter(v => v.credit_entity === filters.employeeId);
    }

    if (filters.voucherNo) {
      filtered = filtered.filter(v => 
        v.voucher_no.toLowerCase().includes(filters.voucherNo.toLowerCase())
      );
    }

    setFilteredVouchers(filtered);
  };

  const deleteVoucher = async (id: string) => {
    if (!confirm('Are you sure you want to delete this voucher?')) return;

    try {
      const { error } = await supabase
        .from('vouchers')
        .delete()
        .eq('id', id);

      if (error) throw error;
      fetchVouchers();
    } catch (error) {
      console.error('Error deleting voucher:', error);
      alert('Error deleting voucher. Please try again.');
    }
  };

  const toggleVoucherSelection = (id: string) => {
    const newSelection = new Set(selectedVouchers);
    if (newSelection.has(id)) {
      newSelection.delete(id);
    } else {
      newSelection.add(id);
    }
    setSelectedVouchers(newSelection);
  };

  const selectAllVouchers = () => {
    if (selectedVouchers.size === filteredVouchers.length) {
      setSelectedVouchers(new Set());
    } else {
      setSelectedVouchers(new Set(filteredVouchers.map(v => v.id)));
    }
  };

  const getSelectedVouchers = (): Voucher[] => {
    return filteredVouchers.filter(v => selectedVouchers.has(v.id));
  };

  const clearFilters = () => {
    setFilters({
      startDate: '',
      endDate: '',
      employeeId: '',
      voucherNo: ''
    });
  };

  const hasActiveFilters = Object.values(filters).some(value => value !== '');

  // Check if Supabase is configured
  if (!isSupabaseConfigured()) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-8">
        <div className="text-center py-12">
          <div className="text-red-600 mb-4">
            <h3 className="text-lg font-semibold">Database Not Connected</h3>
            <p className="text-sm mt-2">Please click "Connect to Supabase" in the top right to set up your database and start managing vouchers.</p>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-8">
        <div className="flex items-center justify-center">
          <div className="text-gray-500">Loading vouchers...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-lg">
      {/* Header */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold text-gray-900">Reimb Vouchers</h2>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg border ${
                showFilters || hasActiveFilters
                  ? 'bg-blue-50 border-blue-300 text-blue-700'
                  : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
              }`}
            >
              <Filter className="w-4 h-4" />
              Filters
              {hasActiveFilters && (
                <span className="bg-blue-100 text-blue-800 text-xs rounded-full px-2 py-1">
                  {Object.values(filters).filter(v => v !== '').length}
                </span>
              )}
            </button>
            {selectedVouchers.size > 0 && (
              <>
                <button
                  onClick={() => onExportPDF(getSelectedVouchers())}
                  className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                >
                  <Download className="w-4 h-4" />
                  Export PDF ({selectedVouchers.size})
                </button>
                <button
                  onClick={() => onExportCSV(getSelectedVouchers())}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                >
                  <Download className="w-4 h-4" />
                  Export CSV ({selectedVouchers.size})
                </button>
                <button
                  onClick={() => onExportDebitHeadEmployeeCSV(getSelectedVouchers())}
                  className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
                >
                  <Download className="w-4 h-4" />
                  Export Matrix CSV ({selectedVouchers.size})
                </button>
              </>
            )}
          </div>
        </div>

        {/* Filters */}
        {showFilters && (
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Start Date
                </label>
                <input
                  type="date"
                  value={filters.startDate}
                  onChange={(e) => setFilters(prev => ({ ...prev, startDate: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  End Date
                </label>
                <input
                  type="date"
                  value={filters.endDate}
                  onChange={(e) => setFilters(prev => ({ ...prev, endDate: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Employee
                </label>
                <select
                  value={filters.employeeId}
                  onChange={(e) => setFilters(prev => ({ ...prev, employeeId: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">All Employees</option>
                  {employees.map(emp => (
                    <option key={emp.id} value={emp.id}>{emp.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Voucher Number
                </label>
                <input
                  type="text"
                  value={filters.voucherNo}
                  onChange={(e) => setFilters(prev => ({ ...prev, voucherNo: e.target.value }))}
                  placeholder="Search voucher number..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              {hasActiveFilters && (
                <button
                  onClick={clearFilters}
                  className="flex items-center gap-2 px-3 py-1 bg-red-100 text-red-700 rounded hover:bg-red-200"
                >
                  <X className="w-4 h-4" />
                  Clear Filters
                </button>
              )}
              <span className="text-sm text-gray-500">
                Showing {filteredVouchers.length} of {vouchers.length} vouchers
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left">
                <input
                  type="checkbox"
                  checked={selectedVouchers.size === filteredVouchers.length && filteredVouchers.length > 0}
                  onChange={selectAllVouchers}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Voucher No.
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Date
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Employee
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Amount
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredVouchers.map((voucher) => (
              <tr key={voucher.id} className="hover:bg-gray-50">
                <td className="px-6 py-4">
                  <input
                    type="checkbox"
                    checked={selectedVouchers.has(voucher.id)}
                    onChange={() => toggleVoucherSelection(voucher.id)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                </td>
                <td className="px-6 py-4 whitespace-nowrap font-mono text-sm">
                  {voucher.voucher_no}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-gray-400" />
                    {format(new Date(voucher.date), 'dd MMM yyyy')}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-gray-400" />
                    <div>
                      <div className="font-medium text-gray-900">
                        {voucher.employee?.name}
                      </div>
                      {voucher.employee?.email && (
                        <div className="text-sm text-gray-500">
                          {voucher.employee.email}
                        </div>
                      )}
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap font-semibold">
                  {formatIndianCurrency(voucher.total_amount)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onView(voucher)}
                      className="p-2 text-blue-600 hover:text-blue-800"
                      title="View/Preview"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onEdit(voucher)}
                      className="p-2 text-gray-600 hover:text-gray-800"
                      title="Edit"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => deleteVoucher(voucher.id)}
                      className="p-2 text-red-600 hover:text-red-800"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {filteredVouchers.length === 0 && (
          <div className="text-center py-12">
            <div className="text-gray-500">
              {hasActiveFilters ? 'No vouchers match the current filters.' : 'No vouchers found.'}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}