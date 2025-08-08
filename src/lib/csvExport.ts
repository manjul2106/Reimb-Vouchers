import { Voucher } from './supabase';
import { format } from 'date-fns';

export function exportVouchersToCSV(vouchers: Voucher[]): void {
  if (vouchers.length === 0) return;

  // Get all unique employees and debit heads
  const employees = new Set<string>();
  const debitHeads = new Set<string>();
  
  vouchers.forEach(voucher => {
    if (voucher.employee?.name) {
      employees.add(voucher.employee.name);
    }
    voucher.debit_heads.forEach(head => {
      debitHeads.add(head.head);
    });
  });

  const employeeList = Array.from(employees).sort();
  const debitHeadList = Array.from(debitHeads).sort();

  // Create CSV headers
  const headers = [
    'Voucher No',
    'Date',
    'Employee',
    'Total Amount',
    ...debitHeadList
  ];

  // Create CSV rows
  const rows = vouchers.map(voucher => {
    const row = [
      voucher.voucher_no,
      format(new Date(voucher.date), 'dd/MM/yyyy'),
      voucher.employee?.name || '',
      voucher.total_amount.toFixed(2)
    ];

    // Add debit head amounts
    debitHeadList.forEach(headName => {
      const debitHead = voucher.debit_heads.find(h => h.head === headName);
      row.push(debitHead ? debitHead.amount.toFixed(2) : '0.00');
    });

    return row;
  });

  // Convert to CSV format
  const csvContent = [
    headers.join(','),
    ...rows.map(row => 
      row.map(cell => 
        typeof cell === 'string' && (cell.includes(',') || cell.includes('"'))
          ? `"${cell.replace(/"/g, '""')}"` // Escape quotes and wrap in quotes
          : cell
      ).join(',')
    )
  ].join('\n');

  // Create and download file
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `Vouchers_Export_${format(new Date(), 'yyyyMMdd')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}

export function exportDebitHeadEmployeeMatrixCSV(vouchers: Voucher[]): void {
  if (vouchers.length === 0) return;

  // Get all unique employees and debit heads
  const employees = new Set<string>();
  const debitHeads = new Set<string>();
  
  vouchers.forEach(voucher => {
    if (voucher.employee?.name) {
      employees.add(voucher.employee.name);
    }
    voucher.debit_heads.forEach(head => {
      debitHeads.add(head.head);
    });
  });

  const employeeList = Array.from(employees).sort();
  const debitHeadList = Array.from(debitHeads).sort();

  // Create a matrix to store totals
  const matrix = new Map<string, Map<string, number>>();
  
  // Initialize matrix
  debitHeadList.forEach(debitHead => {
    matrix.set(debitHead, new Map());
    employeeList.forEach(employee => {
      matrix.get(debitHead)!.set(employee, 0);
    });
  });

  // Populate matrix with data
  vouchers.forEach(voucher => {
    const employeeName = voucher.employee?.name;
    if (!employeeName) return;

    voucher.debit_heads.forEach(head => {
      const currentAmount = matrix.get(head.head)?.get(employeeName) || 0;
      matrix.get(head.head)?.set(employeeName, currentAmount + head.amount);
    });
  });

  // Calculate totals
  const employeeTotals = new Map<string, number>();
  const debitHeadTotals = new Map<string, number>();
  let grandTotal = 0;

  employeeList.forEach(employee => {
    employeeTotals.set(employee, 0);
  });

  debitHeadList.forEach(debitHead => {
    let debitHeadTotal = 0;
    employeeList.forEach(employee => {
      const amount = matrix.get(debitHead)?.get(employee) || 0;
      debitHeadTotal += amount;
      employeeTotals.set(employee, (employeeTotals.get(employee) || 0) + amount);
    });
    debitHeadTotals.set(debitHead, debitHeadTotal);
    grandTotal += debitHeadTotal;
  });

  // Create CSV headers
  const headers = ['Debit Head', ...employeeList, 'Total'];

  // Create CSV rows
  const rows: string[][] = [];
  
  // Add data rows
  debitHeadList.forEach(debitHead => {
    const row = [debitHead];
    employeeList.forEach(employee => {
      const amount = matrix.get(debitHead)?.get(employee) || 0;
      row.push(amount > 0 ? amount.toFixed(2) : '0.00');
    });
    row.push((debitHeadTotals.get(debitHead) || 0).toFixed(2));
    rows.push(row);
  });

  // Add total row
  const totalRow = ['TOTAL'];
  employeeList.forEach(employee => {
    totalRow.push((employeeTotals.get(employee) || 0).toFixed(2));
  });
  totalRow.push(grandTotal.toFixed(2));
  rows.push(totalRow);

  // Convert to CSV format
  const csvContent = [
    headers.join(','),
    ...rows.map(row => 
      row.map(cell => 
        typeof cell === 'string' && (cell.includes(',') || cell.includes('"'))
          ? `"${cell.replace(/"/g, '""')}"` // Escape quotes and wrap in quotes
          : cell
      ).join(',')
    )
  ].join('\n');

  // Create and download file
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `Debit_Head_Employee_Matrix_${format(new Date(), 'yyyyMMdd')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}

export function exportEmployeeWiseCSV(vouchers: Voucher[]): void {
  if (vouchers.length === 0) return;

  // Group vouchers by employee
  const employeeData = new Map<string, { name: string; vouchers: Voucher[]; total: number }>();
  
  vouchers.forEach(voucher => {
    const employeeName = voucher.employee?.name || 'Unknown';
    if (!employeeData.has(employeeName)) {
      employeeData.set(employeeName, {
        name: employeeName,
        vouchers: [],
        total: 0
      });
    }
    
    const empData = employeeData.get(employeeName)!;
    empData.vouchers.push(voucher);
    empData.total += voucher.total_amount;
  });

  // Create CSV headers
  const headers = [
    'Employee Name',
    'Total Reimbursement',
    'Number of Vouchers',
    'Date Range'
  ];

  // Create CSV rows
  const rows = Array.from(employeeData.values()).map(empData => {
    const dates = empData.vouchers.map(v => new Date(v.date)).sort();
    const dateRange = dates.length > 1 
      ? `${format(dates[0], 'dd/MM/yyyy')} - ${format(dates[dates.length - 1], 'dd/MM/yyyy')}`
      : format(dates[0], 'dd/MM/yyyy');

    return [
      empData.name,
      empData.total.toFixed(2),
      empData.vouchers.length.toString(),
      dateRange
    ];
  });

  // Sort by total amount descending
  rows.sort((a, b) => parseFloat(b[1]) - parseFloat(a[1]));

  // Convert to CSV format
  const csvContent = [
    headers.join(','),
    ...rows.map(row => 
      row.map(cell => 
        cell.includes(',') || cell.includes('"')
          ? `"${cell.replace(/"/g, '""')}"` // Escape quotes and wrap in quotes
          : cell
      ).join(',')
    )
  ].join('\n');

  // Create and download file
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `Employee_Reimbursement_Summary_${format(new Date(), 'yyyyMMdd')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}