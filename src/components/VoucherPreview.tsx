import React, { useRef } from 'react';
import { X, Download } from 'lucide-react';
import { Voucher } from '../lib/supabase';
import { formatIndianCurrency, numberToWords } from '../lib/numberToWords';
import { format } from 'date-fns';

interface VoucherPreviewProps {
  voucher: Voucher;
  onClose: () => void;
  onExportPDF: (voucher: Voucher, element?: HTMLElement) => void;
}

export default function VoucherPreview({ voucher, onClose, onExportPDF }: VoucherPreviewProps) {
  const printRef = useRef<HTMLDivElement>(null);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h2 className="text-xl font-bold text-gray-900">Voucher Preview</h2>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onExportPDF(voucher, printRef.current || undefined)}
              className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
            >
              <Download className="w-4 h-4" />
              Export PDF
            </button>
            <button
              onClick={onClose}
              className="p-2 text-gray-500 hover:text-gray-700"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Voucher Content */}
        <div className="p-6">
          <div 
            ref={printRef}
            className="voucher-content bg-white p-8 border border-gray-300"
            style={{
              width: '148mm', // A5 width
              minHeight: '210mm', // A5 height
              margin: '0 auto',
              fontSize: '12px',
              lineHeight: '1.4'
            }}
          >
            {/* Header */}
            <div className="text-center border-b-2 border-black pb-4 mb-6">
              <h1 className="text-2xl font-bold mb-2">REIMBURSEMENT VOUCHER</h1>
              <div className="flex justify-between items-center">
                <div>
                  <strong>Voucher No: </strong>
                  <span className="font-mono">{voucher.voucher_no}</span>
                </div>
                <div>
                  <strong>Date: </strong>
                  {format(new Date(voucher.date), 'dd/MM/yyyy')}
                </div>
              </div>
            </div>

            {/* Main Table */}
            <table className="w-full border-collapse border-2 border-black mb-6">
              <thead>
                <tr>
                  <th className="border border-black px-2 py-3 bg-gray-100 text-left">
                    Particulars
                  </th>
                  <th className="border border-black px-2 py-3 bg-gray-100 text-right w-24">
                    Debit (₹)
                  </th>
                  <th className="border border-black px-2 py-3 bg-gray-100 text-right w-24">
                    Credit (₹)
                  </th>
                </tr>
              </thead>
              <tbody>
                {/* Debit Heads */}
                {voucher.debit_heads.map((head, index) => (
                  <tr key={index}>
                    <td className="border border-black px-2 py-2">
                      {head.head}
                    </td>
                    <td className="border border-black px-2 py-2 text-right font-mono">
                      {head.amount.toFixed(2)}
                    </td>
                    <td className="border border-black px-2 py-2"></td>
                  </tr>
                ))}
                
                {/* Credit Entry */}
                <tr>
                  <td className="border border-black px-2 py-2">
                    <strong>{voucher.employee?.name} (Reimbursement)</strong>
                  </td>
                  <td className="border border-black px-2 py-2"></td>
                  <td className="border border-black px-2 py-2 text-right font-mono">
                    <strong>{voucher.total_amount.toFixed(2)}</strong>
                  </td>
                </tr>

                {/* Total Row */}
                <tr className="bg-gray-50">
                  <td className="border border-black px-2 py-3">
                    <strong>TOTAL</strong>
                  </td>
                  <td className="border border-black px-2 py-3 text-right font-mono">
                    <strong>{voucher.total_amount.toFixed(2)}</strong>
                  </td>
                  <td className="border border-black px-2 py-3 text-right font-mono">
                    <strong>{voucher.total_amount.toFixed(2)}</strong>
                  </td>
                </tr>
              </tbody>
            </table>

            {/* Amount in Words */}
            <div className="mb-6 border border-black p-3">
              <div className="font-semibold mb-1">Amount in Words:</div>
              <div className="italic">{numberToWords(voucher.total_amount)}</div>
            </div>

            {/* Signatures */}
            <div className="flex justify-between mt-12">
              <div className="text-center w-1/2">
                <div className="border-t border-black mt-16 pt-2">
                  <strong>Prepared By</strong>
                  {voucher.prepared_by && (
                    <div className="text-sm mt-1">{voucher.prepared_by}</div>
                  )}
                </div>
              </div>
              <div className="text-center w-1/2">
                <div className="border-t border-black mt-16 pt-2">
                  <strong>Approved By</strong>
                  {voucher.approved_by && (
                    <div className="text-sm mt-1">{voucher.approved_by}</div>
                  )}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="text-center text-xs text-gray-600 mt-8 border-t pt-4">
              Generated on {format(new Date(), 'dd/MM/yyyy HH:mm:ss')}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}